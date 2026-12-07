"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { findLeave, findOverlappingLeave } from "@/domain/cover/gaps";
import { planIndex, type Operation } from "@/domain/plan/plan";
import {
  assess,
  hasStationRecord,
  overlappingShifts,
} from "@/domain/cover/candidates";
import { computeRankFacts } from "@/policy/facts";
import { compareFacts } from "@/policy/engine/rank";
import { candidateOrder } from "@/policy/rules/ranking";
import type { CellItem } from "@/components/cells";
import {
  EMPLOYMENT_LABELS,
  LEAVE_LABELS,
  dateRange,
  formatLongDate,
  isWeekend,
  shiftTimes,
} from "@/components/format";
import { LeaveRangePicker } from "@/components/LeaveRangePicker";
import { Notes, blockedReasons } from "@/components/Notes";
import { datesBetween } from "@/lib/dates";
import type { Leave, Schedule, Staff } from "@/types/schedule";

type Props = {
  schedule: Schedule;
  changes: Operation[];
  items: CellItem[];
  // A shift here was unassigned and someone else now covers it.
  vacated: boolean;
  staff: Staff;
  date: string;
  rect: DOMRect;
  onAdd: (operation: Operation) => void;
  onUndo: (index: number) => void;
  onClose: () => void;
};

const PANEL_WIDTH = 340;

// Opens below the cell, or above it when the cell is in the lower half.
function position(rect: DOMRect) {
  const left = Math.max(
    8,
    Math.min(rect.left, window.innerWidth - PANEL_WIDTH - 8),
  );
  if (rect.bottom > window.innerHeight * 0.6) {
    return {
      left,
      bottom: window.innerHeight - rect.top + 4,
      maxHeight: rect.top - 16,
    };
  }
  return {
    left,
    top: rect.bottom + 4,
    maxHeight: window.innerHeight - rect.bottom - 16,
  };
}

export function CellEditor(props: Props) {
  const { staff, date, rect, onClose } = props;
  const [mode, setMode] = useState<"menu" | "leave" | "assign">("menu");
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [onClose]);

  return (
    <>
      <div className="scrim" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-label={`${staff.name}, ${formatLongDate(date)}`}
        tabIndex={-1}
        className="editor"
        style={{ width: PANEL_WIDTH, ...position(rect) }}
      >
        <header className="editor-head">
          <div>
            <h2>{staff.name}</h2>
            <p>
              {formatLongDate(date)} · {EMPLOYMENT_LABELS[staff.employmentType]}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <span aria-hidden>×</span>
            <span className="sr-only">Close</span>
          </button>
        </header>
        {mode === "menu" && <Menu {...props} onMode={setMode} />}
        {mode === "leave" && (
          <LeaveForm {...props} onBack={() => setMode("menu")} />
        )}
        {mode === "assign" && (
          <AssignList {...props} onBack={() => setMode("menu")} />
        )}
      </div>
    </>
  );
}

function Menu({
  schedule,
  changes,
  items,
  vacated,
  staff,
  date,
  onAdd,
  onUndo,
  onClose,
  onMode,
}: Props & { onMode: (mode: "leave" | "assign") => void }) {
  const typeOf = (id: number) => schedule.shiftTypes.find((t) => t.id === id)!;
  // Nothing else to do here until the unassigned shift is covered or undone.
  const awaitingCover = vacated || items.some((i) => i.state === "unassigned");
  const leave = findLeave(schedule.leave, staff.id, date);
  const done = (action: () => void) => () => {
    action();
    onClose();
  };

  return (
    <div className="editor-body">
      {items.map(({ shift, state }) => {
        const type = typeOf(shift.shiftTypeId);
        const unassignIndex = changes.findIndex(
          (c) => c.kind === "unassign_shift" && c.shiftId === shift.id,
        );
        return (
          <section key={shift.id} className="editor-row">
            <div>
              <strong>{type.code}</strong>
              <span> {shiftTimes(type)}</span>
              {state === "gap" && (
                <p className="note note-blocked">
                  Needs cover. Choose someone in the plan.
                </p>
              )}
              {state === "unassigned" && (
                <p className="note note-blocked">
                  Unassigned. Choose someone in the plan.
                </p>
              )}
              {state === "planned" && (
                <p className="note note-plan">In the plan</p>
              )}
            </div>
            {state === "unassigned" ? (
              <button
                type="button"
                className="btn"
                onClick={done(() => onUndo(unassignIndex))}
              >
                Undo
              </button>
            ) : shift.id < 0 ? (
              <button
                type="button"
                className="btn"
                onClick={done(() => onUndo(planIndex(shift)!))}
              >
                Remove
              </button>
            ) : state !== "normal" ? null : (
              <button
                type="button"
                className="btn btn-danger"
                onClick={done(() =>
                  onAdd({ kind: "unassign_shift", shiftId: shift.id }),
                )}
              >
                Unassign
              </button>
            )}
          </section>
        );
      })}

      {leave && (
        <section className="editor-row">
          <div>
            <strong>{LEAVE_LABELS[leave.type]}</strong>
            <p className="muted">{dateRange(leave.startDate, leave.endDate)}</p>
            {leave.id < 0 && <p className="note note-plan">In the plan</p>}
          </div>
          <button
            type="button"
            className="btn"
            onClick={done(() =>
              leave.id < 0
                ? onUndo(planIndex(leave)!)
                : onAdd({ kind: "remove_leave", leaveId: leave.id }),
            )}
          >
            {leave.id < 0 ? "Undo" : "Remove leave"}
          </button>
        </section>
      )}

      {vacated && items.length === 0 && (
        <p className="muted">
          This shift was unassigned and covered. Undo it from the plan.
        </p>
      )}

      {!leave && !awaitingCover && (
        <MenuButton
          label="Mark as leave"
          icon={<CalendarIcon />}
          onClick={() => onMode("leave")}
        />
      )}
      {!leave && !awaitingCover && items.length === 0 && (
        <MenuButton
          label="Assign a shift"
          icon={<PlusIcon />}
          onClick={() => onMode("assign")}
        />
      )}
    </div>
  );
}

function MenuButton({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button type="button" className="menu-btn" onClick={onClick}>
      <span className="menu-btn-icon" aria-hidden>
        {icon}
      </span>
      <span className="menu-btn-label">{label}</span>
      <span className="menu-btn-chevron" aria-hidden>
        ›
      </span>
    </button>
  );
}

const iconProps = {
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const CalendarIcon = () => (
  <svg {...iconProps}>
    <rect x="3" y="5" width="18" height="16" rx="3" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </svg>
);

const PlusIcon = () => (
  <svg {...iconProps}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

function LeaveForm({
  schedule,
  staff,
  date,
  onAdd,
  onClose,
  onBack,
}: Props & { onBack: () => void }) {
  const [type, setType] = useState<Leave["type"]>("paid_sick");
  const [endDate, setEndDate] = useState(date);
  const clash = findOverlappingLeave(schedule.leave, staff.id, date, endDate);

  return (
    <form
      className="editor-body"
      onSubmit={(e) => {
        e.preventDefault();
        onAdd({
          kind: "add_leave",
          staffId: staff.id,
          type,
          startDate: date,
          endDate: endDate < date ? date : endDate,
        });
        onClose();
      }}
    >
      <label className="field">
        <span>Type of leave</span>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as Leave["type"])}
        >
          {(Object.keys(LEAVE_LABELS) as Leave["type"][]).map((value) => (
            <option key={value} value={value}>
              {LEAVE_LABELS[value]}
            </option>
          ))}
        </select>
      </label>
      <div className="field">
        <span>Last day away</span>
        <LeaveRangePicker start={date} end={endDate} onChange={setEndDate} />
        <p className="picker-summary" aria-live="polite">
          {dateRange(date, endDate)} · {datesBetween(date, endDate).length}{" "}
          {endDate === date ? "day" : "days"}
        </p>
      </div>
      {clash && (
        <p className="note note-blocked" role="alert">
          {staff.name} already has leave{" "}
          {dateRange(clash.startDate, clash.endDate)}. Pick an earlier last day.
        </p>
      )}
      <div className="editor-actions">
        <button type="button" className="btn" onClick={onBack}>
          Back
        </button>
        <button type="submit" className="btn btn-primary" disabled={!!clash}>
          Add to plan
        </button>
      </div>
    </form>
  );
}

function AssignList({
  schedule,
  staff,
  date,
  onAdd,
  onClose,
  onBack,
}: Props & { onBack: () => void }) {
  const options = useMemo(() => {
    const dayType = isWeekend(date) ? "weekend" : "weekday";
    return schedule.shiftTypes
      .filter(
        (t) =>
          t.dayType === dayType &&
          hasStationRecord(schedule, staff, t.stationCode),
      )
      .map((type) => {
        const target = { shiftTypeId: type.id, startDate: date };
        const assessment = assess(schedule, staff, target);
        const rank = computeRankFacts(
          schedule,
          staff,
          target,
          assessment,
          false,
        );
        return { type, assessment, rank };
      })
      .sort(
        (a, b) =>
          compareFacts(candidateOrder, a.rank, b.rank) ||
          a.type.code.localeCompare(b.type.code),
      );
  }, [schedule, staff, date]);

  const isBlocked = (o: (typeof options)[number]) =>
    o.assessment.eligibility.status === "blocked";
  const available = options.filter((o) => !isBlocked(o));
  const blocked = options.filter(isBlocked);

  return (
    <div className="editor-body">
      <p className="muted">Choose a shift for {staff.name}.</p>
      {available.length === 0 ? (
        <p className="note note-blocked">
          {staff.name} is not eligible for any shift on this day.
        </p>
      ) : (
        <ul className="assign-list">
          {available.map(({ type, assessment }) => (
            <li key={type.id}>
              <button
                type="button"
                className="assign-btn"
                onClick={() => {
                  onAdd({
                    kind: "assign_shift",
                    staffId: staff.id,
                    target: { shiftTypeId: type.id, startDate: date },
                  });
                  onClose();
                }}
              >
                <span>
                  <strong>{type.code}</strong> {shiftTimes(type)}
                </span>
                <Notes assessment={assessment} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {blocked.length > 0 && (
        <details className="blocked">
          <summary>Not eligible ({blocked.length})</summary>
          <dl>
            {blocked.map(({ type, assessment }) => {
              const clashes = overlappingShifts(schedule, staff, {
                shiftTypeId: type.id,
                startDate: date,
              });
              return (
                <div key={type.id}>
                  <dt>
                    {type.code} <span>{shiftTimes(type)}</span>
                  </dt>
                  <dd>{blockedReasons(assessment).join(" · ")}</dd>
                  {clashes.map((c) => (
                    <dd key={`${c.startDate}-${c.shiftType.id}`}>
                      <span>
                        Clashes with {c.shiftType.code}{" "}
                        {formatLongDate(c.startDate)} {shiftTimes(c.shiftType)}
                      </span>
                    </dd>
                  ))}
                </div>
              );
            })}
          </dl>
        </details>
      )}
      <div className="editor-actions">
        <button type="button" className="btn" onClick={onBack}>
          Back
        </button>
      </div>
    </div>
  );
}
