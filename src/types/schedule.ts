import type {
  leave,
  shift,
  shiftType,
  staff,
  staffStation,
  station,
} from "@/server/db/schema";

export type Staff = typeof staff.$inferSelect;
export type ShiftType = typeof shiftType.$inferSelect;
export type Shift = typeof shift.$inferSelect;
type Station = typeof station.$inferSelect;
type StaffStation = typeof staffStation.$inferSelect;
export type Leave = typeof leave.$inferSelect;

export type Schedule = {
  start: string;
  end: string;
  staff: Staff[];
  shiftTypes: ShiftType[];
  shifts: Shift[];
  // Shifts on the day before the period and the day after it, so rest across
  // the period's edges can be checked. Not part of the period itself.
  borderShifts: Shift[];
  stations: Station[];
  staffStations: StaffStation[];
  leave: Leave[];
};
