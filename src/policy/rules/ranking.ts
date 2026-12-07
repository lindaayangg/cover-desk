import type { Criterion } from "../engine/rank";
import type { GapFacts, RankFacts } from "../facts";

/**
 * Who to suggest first. Line order matters: two people are compared from the
 * top and the first line on which they differ decides, so a lower line can
 * never outweigh a higher one. Values inside `order` are listed best first;
 * one left out would rank ahead of all of them, so list every value.
 *
 * @example
 * // With weekHours above employmentType, a casual at 16 h goes before a
 * // full-timer at 40 h. Swap the two lines and the full-timer goes first.
 */
export const candidateOrder: Criterion<RankFacts>[] = [
  { prefer: "stationStatus", order: ["qualified", "excluded"] },
  { prefer: "needsApproval", order: [false, true] },
  { prefer: "overtime", order: [false, true] },
  { prefer: "neededElsewhere", order: [false, true] },
  { lowest: "weekHours", step: 8 },
  {
    prefer: "employmentType",
    order: ["full_time", "part_time", "casual", "student"],
  },
  { lowest: "periodShifts" },
];

/**
 * Which gap to fill first, read the same way as `candidateOrder`: by date, then
 * the more important station, then the gap fewest people can cover.
 */
export const gapOrder: Criterion<GapFacts>[] = [
  { lowest: "date" },
  { lowest: "stationPriority" },
  { lowest: "eligibleCount" },
  { lowest: "startTime" },
];
