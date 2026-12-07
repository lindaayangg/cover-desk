import type { Operation } from "@/domain/plan/plan";
import type { Leave, Schedule, ShiftType, Staff } from "@/types/schedule";

export const LEAVE_LABELS: Record<Leave["type"], string> = {
  paid_sick: "Sick (paid)",
  unpaid_sick: "Sick (unpaid)",
  vacation: "Vacation",
  bereavement: "Bereavement",
  off: "Day off",
  other: "Other leave",
};

export const EMPLOYMENT_LABELS: Record<Staff["employmentType"], string> = {
  full_time: "Full-time",
  part_time: "Part-time",
  casual: "Casual",
  student: "Student",
};

const pad = (n: number) => String(n).padStart(2, "0");

// "07:30–15:30"; a shift past midnight just wraps.
export function shiftTimes(type: ShiftType) {
  const [h, m] = type.startTime.split(":").map(Number);
  const end = (h * 60 + m + type.lengthMinutes) % (24 * 60);
  return `${pad(h)}:${pad(m)}–${pad(Math.floor(end / 60))}:${pad(end % 60)}`;
}

const dayFormat = (options: Intl.DateTimeFormatOptions) => (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    ...options,
    timeZone: "UTC",
  });

export const formatWeekday = dayFormat({ weekday: "short" });
export const formatDayNumber = dayFormat({ day: "numeric" });
export const formatShortDate = dayFormat({ month: "short", day: "numeric" });
export const formatLongDate = dayFormat({
  weekday: "short",
  month: "short",
  day: "numeric",
});
export const formatFullDate = dayFormat({
  month: "short",
  day: "numeric",
  year: "numeric",
});

export const isWeekend = (date: string) => {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
};

export function dateRange(start: string, end: string) {
  return start === end
    ? formatLongDate(start)
    : `${formatShortDate(start)} – ${formatShortDate(end)}`;
}

// Plain-language line for one operation in the plan.
export function describeOperation(schedule: Schedule, operation: Operation) {
  const staffName = (id: number | null) =>
    id === null
      ? "Open shift"
      : (schedule.staff.find((s) => s.id === id)?.name ?? "Unknown");
  const shiftLabel = (shiftTypeId: number, date: string) => {
    const type = schedule.shiftTypes.find((t) => t.id === shiftTypeId);
    return `${type?.code ?? "?"} on ${formatLongDate(date)}`;
  };
  const savedShift = (id: number) => schedule.shifts.find((s) => s.id === id);

  switch (operation.kind) {
    case "add_leave":
      return {
        title: `${staffName(operation.staffId)}: ${LEAVE_LABELS[operation.type]}`,
        detail: dateRange(operation.startDate, operation.endDate),
      };
    case "remove_leave": {
      const leave = schedule.leave.find((l) => l.id === operation.leaveId);
      return {
        title: `${leave ? staffName(leave.staffId) : "Leave"}: remove leave`,
        detail: leave ? dateRange(leave.startDate, leave.endDate) : "",
      };
    }
    case "unassign_shift":
    case "delete_shift": {
      const shift = savedShift(operation.shiftId);
      const verb =
        operation.kind === "unassign_shift" ? "unassign shift" : "delete shift";
      return {
        title: `${shift ? staffName(shift.staffId) : "Staff"}: ${verb}`,
        detail: shift ? shiftLabel(shift.shiftTypeId, shift.startDate) : "",
      };
    }
    case "assign_shift": {
      const { target } = operation;
      if (!("shiftId" in target)) {
        return {
          title: `${staffName(operation.staffId)}: assign shift`,
          detail: shiftLabel(target.shiftTypeId, target.startDate),
        };
      }
      const shift = savedShift(target.shiftId);
      return {
        title: `${staffName(operation.staffId)} covers`,
        detail: shift
          ? `${shiftLabel(shift.shiftTypeId, shift.startDate)} (for ${staffName(shift.staffId)})`
          : "",
      };
    }
  }
}
