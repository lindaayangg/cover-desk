import { leaveType } from "@/lib/db/schema";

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

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  return new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);
}

export function parseLeave(input: Record<string, unknown>): ParseResult {
  const errors: string[] = [];
  const { staffId, type, startDate, endDate } = input;

  if (!Number.isInteger(staffId) || (staffId as number) < 1) {
    errors.push("staffId must be a positive whole number");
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
