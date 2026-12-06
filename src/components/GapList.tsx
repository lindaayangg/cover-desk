import { findGaps } from "@/domain/gaps";
import { computeCandidates, type Candidate } from "@/policy/candidates";
import type { Schedule, Shift } from "@/types/schedule";

const SHOWN = 5;

const formatDay = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

function CandidateRow({
  candidate,
  onCover,
}: {
  candidate: Candidate;
  onCover: () => void;
}) {
  return (
    <li>
      {candidate.staff.name}
      {candidate.overtimeReasons.length > 0 && (
        <span className="overtime">
          {" "}
          · overtime ({candidate.overtimeReasons.map((r) => r.label).join(", ")}
          )
        </span>
      )}{" "}
      <button type="button" onClick={onCover}>
        Cover
      </button>
    </li>
  );
}

export function GapList({
  schedule,
  onCover,
  onDelete,
}: {
  schedule: Schedule;
  onCover: (shift: Shift, staffId: number) => void;
  onDelete: (shift: Shift) => void;
}) {
  const gaps = findGaps(schedule);
  const nameOf = new Map(schedule.staff.map((s) => [s.id, s.name]));
  const codeOf = new Map(schedule.shiftTypes.map((t) => [t.id, t.code]));

  if (gaps.length === 0) return <p>No uncovered shifts.</p>;

  return (
    <>
      <h2>Uncovered shifts ({gaps.length})</h2>
      <ul className="gaps">
        {gaps.map(({ shift, leave }) => {
          const candidates = computeCandidates(schedule, { shiftId: shift.id });
          const row = (c: Candidate) => (
            <CandidateRow
              key={c.staff.id}
              candidate={c}
              onCover={() => onCover(shift, c.staff.id)}
            />
          );
          return (
            <li key={shift.id}>
              <strong>
                {formatDay(shift.startDate)} · {codeOf.get(shift.shiftTypeId)} ·{" "}
                {leave && shift.staffId !== null
                  ? `${nameOf.get(shift.staffId)} is away (${leave.type.replaceAll("_", " ")})`
                  : "nobody assigned"}
              </strong>{" "}
              <button type="button" onClick={() => onDelete(shift)}>
                Not needed: delete shift
              </button>
              {candidates.length === 0 ? (
                <p>No one is eligible.</p>
              ) : (
                <ol className="candidates">
                  {candidates.slice(0, SHOWN).map(row)}
                </ol>
              )}
              {candidates.length > SHOWN && (
                <details>
                  <summary>{candidates.length - SHOWN} more</summary>
                  <ol className="candidates" start={SHOWN + 1}>
                    {candidates.slice(SHOWN).map(row)}
                  </ol>
                </details>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
