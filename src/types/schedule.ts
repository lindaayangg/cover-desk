import type { leave, shift, shiftType, staff } from "@/server/db/schema";

export type Staff = typeof staff.$inferSelect;
export type ShiftType = typeof shiftType.$inferSelect;
export type Shift = typeof shift.$inferSelect;
export type Leave = typeof leave.$inferSelect;

export type Schedule = {
  start: string;
  end: string;
  staff: Staff[];
  shiftTypes: ShiftType[];
  shifts: Shift[];
  leave: Leave[];
};
