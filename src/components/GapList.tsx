import { findGaps } from "@/domain/gaps";
import type { Schedule } from "@/types/schedule";

const day = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

export function GapList({ schedule }: { schedule: Schedule }) {
  const gaps = findGaps(schedule);
  const nameOf = new Map(schedule.staff.map((s) => [s.id, s.name]));
  const codeOf = new Map(schedule.shiftTypes.map((t) => [t.id, t.code]));

  if (gaps.length === 0) return <p>No uncovered shifts.</p>;

  return (
    <>
      <h2>Uncovered shifts ({gaps.length})</h2>
      <ul className="gaps">
        {gaps.map(({ shift, leave }) => (
          <li key={shift.id}>
            {day(shift.startDate)} · {codeOf.get(shift.shiftTypeId)} ·{" "}
            {nameOf.get(shift.staffId)} is away ({leave.type.replace("_", " ")})
          </li>
        ))}
      </ul>
    </>
  );
}
