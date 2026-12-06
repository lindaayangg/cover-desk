"use client";

import type { FormEvent } from "react";
import type { Operation } from "@/domain/plan";
import type { Leave, Staff } from "@/types/schedule";

const label = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", " ");

type Props = {
  staff: Staff;
  date: string;
  leave: Leave | null;
  // The operation behind this leave when it is only planned.
  planIndex: number | null;
  leaveTypes: readonly string[];
  onAdd: (operation: Operation) => void;
  onDiscard: (index: number) => void;
  onClose: () => void;
};

export function LeavePanel({
  staff,
  date,
  leave,
  planIndex,
  leaveTypes,
  onAdd,
  onDiscard,
  onClose,
}: Props) {
  function mark(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onAdd({
      kind: "add_leave",
      staffId: staff.id,
      type: data.get("type") as Leave["type"],
      startDate: date,
      endDate: data.get("endDate") as string,
    });
    onClose();
  }

  function remove(leave: Leave) {
    if (planIndex !== null) onDiscard(planIndex);
    else onAdd({ kind: "remove_leave", leaveId: leave.id });
    onClose();
  }

  return (
    <div className="leave-panel" role="dialog" aria-label="Leave">
      <strong>
        {staff.name} · {date}
      </strong>
      {leave ? (
        <>
          <span>
            {label(leave.type)} {leave.startDate} – {leave.endDate}
            {planIndex !== null && " (planned)"}
          </span>
          <button type="button" onClick={() => remove(leave)}>
            {planIndex !== null ? "Discard" : "Add removal to plan"}
          </button>
        </>
      ) : (
        <form onSubmit={mark}>
          <select name="type" aria-label="Type" defaultValue={leaveTypes[0]}>
            {leaveTypes.map((t) => (
              <option key={t} value={t}>
                {label(t)}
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
          <button type="submit">Add to plan</button>
        </form>
      )}
      <button type="button" onClick={onClose}>
        Cancel
      </button>
    </div>
  );
}
