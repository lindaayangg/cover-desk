import type { Operation } from "@/domain/plan";
import type { Schedule } from "@/types/schedule";

const range = (start: string, end: string) =>
  start === end ? start : `${start} – ${end}`;

export function PlanList({
  schedule,
  plan,
  onDiscard,
  onApprove,
  notice,
}: {
  // The saved schedule, so a removal can say which leave it removes.
  schedule: Schedule;
  plan: Operation[];
  onDiscard: (index: number) => void;
  onApprove: () => void;
  notice: string | null;
}) {
  const nameOf = new Map(schedule.staff.map((s) => [s.id, s.name]));
  const codeOf = new Map(schedule.shiftTypes.map((t) => [t.id, t.code]));

  function describe(operation: Operation) {
    switch (operation.kind) {
      case "add_leave":
        return `Add ${operation.type.replaceAll("_", " ")}: ${nameOf.get(operation.staffId)}, ${range(operation.startDate, operation.endDate)}`;
      case "remove_leave": {
        const leave = schedule.leave.find((l) => l.id === operation.leaveId);
        return leave
          ? `Remove ${leave.type.replaceAll("_", " ")}: ${nameOf.get(leave.staffId)}, ${range(leave.startDate, leave.endDate)}`
          : `Remove leave ${operation.leaveId}`;
      }
      case "assign_shift":
        return `Assign ${codeOf.get(operation.shiftTypeId)}: ${nameOf.get(operation.staffId)}, ${operation.startDate}`;
      case "remove_shift": {
        const shift = schedule.shifts.find((s) => s.id === operation.shiftId);
        return shift
          ? `Remove ${codeOf.get(shift.shiftTypeId)}: ${nameOf.get(shift.staffId)}, ${shift.startDate}`
          : `Remove shift ${operation.shiftId}`;
      }
    }
  }

  return (
    <section>
      <h2>Plan ({plan.length})</h2>
      {plan.length === 0 ? (
        <p>Click a cell to add to the plan. Nothing is saved until approved.</p>
      ) : (
        <ul className="plan">
          {plan.map((operation, i) => (
            <li key={i}>
              {describe(operation)}{" "}
              <button type="button" onClick={() => onDiscard(i)}>
                Discard
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={onApprove} disabled={plan.length === 0}>
        Approve plan
      </button>
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
