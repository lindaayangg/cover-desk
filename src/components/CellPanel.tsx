"use client";

import type { FormEvent } from "react";
import type { Cell } from "@/components/schedule-grid";
import { planIndex, type Operation } from "@/domain/plan";
import { isWeekend } from "@/lib/dates";
import type { Leave, ShiftType, Staff } from "@/types/schedule";

const humanize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", " ");

type Props = {
  staff: Staff;
  date: string;
  cell: Cell;
  shiftTypes: ShiftType[];
  leaveTypes: readonly string[];
  onAdd: (operation: Operation) => void;
  onDiscard: (index: number) => void;
  onClose: () => void;
};

export function CellPanel({
  staff,
  date,
  cell,
  shiftTypes,
  leaveTypes,
  onAdd,
  onDiscard,
  onClose,
}: Props) {
  const leavePlan = cell.leave && planIndex(cell.leave);

  // Shift types for this kind of day come first; nothing is hidden.
  const today = isWeekend(date) ? "weekend" : "weekday";
  const groups = [today, today === "weekday" ? "weekend" : "weekday"] as const;

  function act(operation: Operation) {
    onAdd(operation);
    onClose();
  }

  function discard(index: number) {
    onDiscard(index);
    onClose();
  }

  function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    act({
      kind: "assign_shift",
      staffId: staff.id,
      target: { shiftTypeId: Number(data.get("shiftTypeId")), startDate: date },
    });
  }

  function mark(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    act({
      kind: "add_leave",
      staffId: staff.id,
      type: data.get("type") as Leave["type"],
      startDate: date,
      endDate: data.get("endDate") as string,
    });
  }

  return (
    <div className="cell-panel" role="dialog" aria-label="Cell">
      <strong>
        {staff.name} · {date}
      </strong>

      {cell.shifts.map((shift) => {
        const index = planIndex(shift);
        return (
          <span key={shift.id}>
            {shift.code}
            {index !== null && " (planned)"}{" "}
            <button
              type="button"
              onClick={() =>
                index !== null
                  ? discard(index)
                  : act({ kind: "unassign_shift", shiftId: shift.id })
              }
            >
              {index !== null ? "Discard" : "Unassign"}
            </button>
            {index === null && (
              <button
                type="button"
                onClick={() => act({ kind: "delete_shift", shiftId: shift.id })}
              >
                Delete shift
              </button>
            )}
          </span>
        );
      })}

      {cell.shifts.length === 0 && (
        <form onSubmit={assign}>
          <select
            name="shiftTypeId"
            aria-label="Shift"
            required
            defaultValue=""
          >
            <option value="" disabled>
              Shift…
            </option>
            {groups.map((group) => (
              <optgroup key={group} label={humanize(group)}>
                {shiftTypes
                  .filter((t) => t.dayType === group)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code} · {t.startTime.slice(0, 5)}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <button type="submit">Assign shift</button>
        </form>
      )}

      {cell.leave ? (
        <span>
          {humanize(cell.leave.type)} {cell.leave.startDate} –{" "}
          {cell.leave.endDate}
          {leavePlan !== null && " (planned)"}{" "}
          <button
            type="button"
            onClick={() =>
              leavePlan !== null
                ? discard(leavePlan)
                : act({ kind: "remove_leave", leaveId: cell.leave!.id })
            }
          >
            {leavePlan !== null ? "Discard" : "Remove leave"}
          </button>
        </span>
      ) : (
        <form onSubmit={mark}>
          <select
            name="type"
            aria-label="Leave type"
            defaultValue={leaveTypes[0]}
          >
            {leaveTypes.map((t) => (
              <option key={t} value={t}>
                {humanize(t)}
              </option>
            ))}
          </select>
          <label>
            through{" "}
            <input
              type="date"
              name="endDate"
              min={date}
              defaultValue={date}
              required
            />
          </label>
          <button type="submit">Mark leave</button>
        </form>
      )}

      <button type="button" onClick={onClose}>
        Cancel
      </button>
    </div>
  );
}
