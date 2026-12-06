import type { EligibilityRule } from "../types";

export const eligibilityRules: EligibilityRule[] = [
  {
    id: "on_leave",
    label: "On leave",
    outcome: "blocked",
    when: [{ fact: "onLeave", op: "eq", value: true }],
  },
  {
    id: "already_booked",
    label: "Overlaps a shift they already work",
    outcome: "blocked",
    when: [{ fact: "alreadyBooked", op: "eq", value: true }],
  },
  {
    id: "min_rest",
    label: "Less than 8 hours rest",
    outcome: "blocked",
    when: [{ fact: "restHours", op: "lt", value: 8 }],
  },
  {
    id: "station_unknown",
    label: "No record for this station",
    outcome: "blocked",
    when: [{ fact: "stationStatus", op: "eq", value: "unknown" }],
  },
  {
    id: "station_excluded",
    label: "Excluded from this station",
    outcome: "needs_approval",
    when: [{ fact: "stationStatus", op: "eq", value: "excluded" }],
  },
  {
    id: "student_approval",
    label: "Student cover needs approval",
    outcome: "needs_approval",
    when: [{ fact: "employmentType", op: "eq", value: "student" }],
  },
];
