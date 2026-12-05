import { isCalendarDate } from "@/lib/dates";
import { isId } from "@/lib/ids";
import { leaveType } from "@/server/db/schema";

type LeaveType = (typeof leaveType.enumValues)[number];

type LeaveInput = {
  staffId: number;
  type: LeaveType;
  startDate: string;
  endDate: string;
};

type ParseResult =
  | { ok: true; value: LeaveInput }
  | { ok: false; errors: string[] };

export function parseLeave(input: Record<string, unknown>): ParseResult {
  const errors: string[] = [];
  const { staffId, type, startDate, endDate } = input;

  if (!isId(staffId)) {
    errors.push("staffId must be a valid id");
  }
  if (!leaveType.enumValues.includes(type as LeaveType)) {
    errors.push(`type must be one of: ${leaveType.enumValues.join(", ")}`);
  }
  const startOk = isCalendarDate(startDate);
  const endOk = isCalendarDate(endDate);
  if (!startOk) errors.push("startDate must be a real date as YYYY-MM-DD");
  if (!endOk) errors.push("endDate must be a real date as YYYY-MM-DD");
  if (startOk && endOk && endDate < startDate) {
    errors.push("endDate must not be before startDate");
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, value: input as LeaveInput };
}
