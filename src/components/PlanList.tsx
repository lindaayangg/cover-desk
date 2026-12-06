import type { Gap } from "@/domain/gaps";
import type { Operation } from "@/domain/plan";
import type { Schedule } from "@/types/schedule";

const formatRange = (start: string, end: string) =>
  start === end ? start : `${start} – ${end}`;

export function PlanList({
  schedule,
  plan,
  uncovered,
  onDiscard,
  onApprove,
  approving,
  notice,
  errors,
}: {
  // The saved schedule, so a removal can say which leave it removes.
  schedule: Schedule;
  plan: Operation[];
  // Gaps left after the plan. Approving is allowed with gaps open.
  uncovered: { created: Gap[]; existing: Gap[] };
  onDiscard: (index: number) => void;
  onApprove: () => void;
  approving: boolean;
  notice: string | null;
  // Why the server refused the plan; nothing was saved.
  errors: string[];
}) {
  const nameOf = new Map(schedule.staff.map((s) => [s.id, s.name]));
  const codeOf = new Map(schedule.shiftTypes.map((t) => [t.id, t.code]));

  const owner = (staffId: number | null) =>
    staffId === null ? "open" : nameOf.get(staffId);

  function describe(operation: Operation) {
    switch (operation.kind) {
      case "add_leave":
        return `Add ${operation.type.replaceAll("_", " ")}: ${nameOf.get(operation.staffId)}, ${formatRange(operation.startDate, operation.endDate)}`;
      case "remove_leave": {
        const leave = schedule.leave.find((l) => l.id === operation.leaveId);
        return leave
          ? `Remove ${leave.type.replaceAll("_", " ")}: ${nameOf.get(leave.staffId)}, ${formatRange(leave.startDate, leave.endDate)}`
          : `Remove leave ${operation.leaveId}`;
      }
      case "assign_shift": {
        const { target } = operation;
        if (!("shiftId" in target)) {
          return `Assign ${codeOf.get(target.shiftTypeId)}: ${nameOf.get(operation.staffId)}, ${target.startDate}`;
        }
        const shift = schedule.shifts.find((s) => s.id === target.shiftId);
        return shift
          ? `Assign ${codeOf.get(shift.shiftTypeId)} on ${shift.startDate}: ${owner(shift.staffId)} → ${owner(operation.staffId)}`
          : `Assign shift ${target.shiftId}`;
      }
      case "delete_shift": {
        const shift = schedule.shifts.find((s) => s.id === operation.shiftId);
        return shift
          ? `Delete ${codeOf.get(shift.shiftTypeId)}: ${owner(shift.staffId)}, ${shift.startDate}`
          : `Delete shift ${operation.shiftId}`;
      }
      case "unassign_shift": {
        const shift = schedule.shifts.find((s) => s.id === operation.shiftId);
        return shift
          ? `Unassign ${codeOf.get(shift.shiftTypeId)}: ${owner(shift.staffId)}, ${shift.startDate}`
          : `Unassign shift ${operation.shiftId}`;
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
      {uncovered.created.length + uncovered.existing.length > 0 && (
        <div className="warning">
          <p>
            After this plan,{" "}
            {uncovered.created.length + uncovered.existing.length} shift
            {uncovered.created.length + uncovered.existing.length === 1
              ? ""
              : "s"}{" "}
            will stay uncovered ({uncovered.created.length} from this plan,{" "}
            {uncovered.existing.length} already). You can still approve.
          </p>
          <ul>
            {uncovered.created.map(({ shift }) => (
              <li key={shift.id}>
                {shift.startDate} · {codeOf.get(shift.shiftTypeId)}
              </li>
            ))}
          </ul>
        </div>
      )}
      <button
        type="button"
        onClick={onApprove}
        disabled={plan.length === 0 || approving}
      >
        {approving ? "Approving…" : "Approve plan"}
      </button>
      {notice && <p role="status">{notice}</p>}
      {errors.length > 0 && (
        <ul role="alert" className="plan-errors">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
