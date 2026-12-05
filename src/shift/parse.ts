import { isCalendarDate } from "@/lib/dates";
import { isId } from "@/lib/ids";

type ShiftInput = {
  staffId: number;
  shiftTypeId: number;
  startDate: string;
};

type ParseResult =
  | { ok: true; value: ShiftInput }
  | { ok: false; errors: string[] };

export function parseShift(input: Record<string, unknown>): ParseResult {
  const errors: string[] = [];
  const { staffId, shiftTypeId, startDate } = input;

  if (!isId(staffId)) errors.push("staffId must be a valid id");
  if (!isId(shiftTypeId)) {
    errors.push("shiftTypeId must be a valid id");
  }
  if (!isCalendarDate(startDate)) {
    errors.push("startDate must be a real date as YYYY-MM-DD");
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, value: input as ShiftInput };
}
