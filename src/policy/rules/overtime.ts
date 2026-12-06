import type { OvertimeRule } from "../types";

const PART_TIME_MAX_PERIOD_SHIFTS = 10;
const MAX_WEEKLY_HOURS = 40;

export const overtimeRules: OvertimeRule[] = [
  {
    id: "overtime_week",
    label: "Over 40 hours this week",
    outcome: "overtime",
    when: [{ fact: "weekHours", op: "gt", value: MAX_WEEKLY_HOURS }],
  },
  {
    id: "part_time_period",
    label: `Over ${PART_TIME_MAX_PERIOD_SHIFTS} shifts this period`,
    outcome: "overtime",
    when: [
      { fact: "employmentType", op: "eq", value: "part_time" },
      { fact: "periodShifts", op: "gt", value: PART_TIME_MAX_PERIOD_SHIFTS },
    ],
  },
];
