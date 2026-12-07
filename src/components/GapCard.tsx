"use client";

import { useState } from "react";
import { formerOwnerId, type OpenShift } from "@/components/cells";
import type { Ranking } from "@/domain/cover/candidates";
import {
  EMPLOYMENT_LABELS,
  LEAVE_LABELS,
  formatLongDate,
  shiftTimes,
} from "@/components/format";
import { NotEligible } from "@/components/NotEligible";
import { StatusBadges, reasonsText } from "@/components/Notes";
import type { Schedule, Shift } from "@/types/schedule";

export type GapView = {
  open: OpenShift;
  candidates: Ranking;
  chosenId: number | null;
};

const VISIBLE = 5;

function NeededWarning({
  schedule,
  shift,
}: {
  schedule: Schedule;
  shift: Shift;
}) {
  const type = schedule.shiftTypes.find((t) => t.id === shift.shiftTypeId)!;
  return (
    <p className="candidate-warning">
      <span aria-hidden>⚠</span>
      <span>
        Only cover for <b>{type.code}</b>,{" "}
        <b>{formatLongDate(shift.startDate)}</b>
      </span>
    </p>
  );
}

export function GapCard({
  schedule,
  gap,
  onChoose,
  onDelete,
}: {
  schedule: Schedule;
  gap: GapView;
  onChoose: (shift: Shift, staffId: number | null) => void;
  onDelete: (shift: Shift) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const { shift, cause } = gap.open;
  const type = schedule.shiftTypes.find((t) => t.id === shift.shiftTypeId)!;
  const owner = schedule.staff.find(
    (s) => s.id === formerOwnerId(schedule, gap.open),
  );

  const { eligible, blocked } = gap.candidates;
  const visible = showAll
    ? eligible
    : eligible.filter((c, i) => i < VISIBLE || c.staff.id === gap.chosenId);

  return (
    <article className="gap-card" data-covered={gap.chosenId !== null}>
      <header>
        <h3>
          {type.code} <span>{shiftTimes(type)}</span>
        </h3>
        <p>
          {formatLongDate(shift.startDate)} ·{" "}
          {cause.kind === "leave"
            ? `${owner?.name} is on ${LEAVE_LABELS[cause.leave.type].toLowerCase()}`
            : owner
              ? `Unassigned from ${owner.name}`
              : "Nobody assigned"}
        </p>
        {gap.chosenId === null && (
          <button
            type="button"
            className="link-btn"
            onClick={() => onDelete(shift)}
          >
            Not needed? Delete shift
          </button>
        )}
      </header>

      {eligible.length === 0 ? (
        <p className="note note-blocked">
          No one is eligible to cover this shift.
        </p>
      ) : (
        <ol className="candidates" aria-label={`Ranked cover for ${type.code}`}>
          {visible.map((c) => {
            const rank = eligible.indexOf(c) + 1;
            const selected = c.staff.id === gap.chosenId;
            return (
              <li
                key={c.staff.id}
                className="candidate"
                data-selected={selected}
              >
                <span className="rank" aria-hidden>
                  {rank}
                </span>
                <div className="candidate-body">
                  <p className="candidate-name">
                    {c.staff.name}
                    <small>{EMPLOYMENT_LABELS[c.staff.employmentType]}</small>
                    {rank === 1 && c.eligibility.status === "ok" && (
                      <span className="chip">Best match</span>
                    )}
                  </p>
                  <p className="candidate-reasons">
                    {c.weekHours} h this week with this shift
                  </p>
                  {reasonsText(c) && (
                    <p className="candidate-reasons">{reasonsText(c)}</p>
                  )}
                  {c.neededFor && (
                    <NeededWarning schedule={schedule} shift={c.neededFor} />
                  )}
                </div>
                <div className="candidate-action">
                  <StatusBadges assessment={c} />
                  <button
                    type="button"
                    className={
                      selected
                        ? "btn btn-select btn-selected"
                        : "btn btn-select"
                    }
                    aria-pressed={selected}
                    onClick={() =>
                      onChoose(shift, selected ? null : c.staff.id)
                    }
                  >
                    {selected ? "✓ Selected" : "Select"}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {eligible.length > VISIBLE && (
        <button
          type="button"
          className="link-btn"
          onClick={() => setShowAll((v) => !v)}
        >
          {showAll ? "Show fewer" : `Show all ${eligible.length} eligible`}
        </button>
      )}

      {blocked.length > 0 && <NotEligible candidates={blocked} />}
    </article>
  );
}
