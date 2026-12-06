import type { Leave, Schedule } from "@/types/schedule";

// One operation in the plan. Nothing is saved until the manager approves.
export type Operation =
  | {
      kind: "add_leave";
      staffId: number;
      type: Leave["type"];
      startDate: string;
      endDate: string;
    }
  | { kind: "remove_leave"; leaveId: number };

// Planned leave has no database id yet, so it gets a negative one from its
// position in the list.
export const planIndex = (leave: Leave) =>
  leave.id < 0 ? -leave.id - 1 : null;

// The schedule as it would be if the whole plan were approved.
export function applyPlan(schedule: Schedule, plan: Operation[]): Schedule {
  const removed = new Set(
    plan.flatMap((c) => (c.kind === "remove_leave" ? [c.leaveId] : [])),
  );
  const added = plan.flatMap((c, i): Leave[] =>
    c.kind === "add_leave"
      ? [
          {
            id: -(i + 1),
            staffId: c.staffId,
            type: c.type,
            startDate: c.startDate,
            endDate: c.endDate,
          },
        ]
      : [],
  );
  return {
    ...schedule,
    leave: [...schedule.leave.filter((l) => !removed.has(l.id)), ...added],
  };
}
