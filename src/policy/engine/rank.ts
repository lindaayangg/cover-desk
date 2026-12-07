/**
 * One line of a ranking: either listed values, best first, or smaller is better.
 *
 * @example
 * { prefer: "overtime", order: [false, true] } // not on overtime goes first
 * { lowest: "weekHours", step: 8 }             // 12 h and 16 h tie, 20 h is later
 */
export type Criterion<F> =
  | { [K in keyof F]: { prefer: K; order: F[K][] } }[keyof F]
  // A step groups close values together, so the next line can decide.
  | { lowest: keyof F; step?: number };

function computeKey<F>(criterion: Criterion<F>, facts: F) {
  if ("prefer" in criterion) {
    return criterion.order.indexOf(facts[criterion.prefer]);
  }
  const value = facts[criterion.lowest];
  return criterion.step ? Math.ceil((value as number) / criterion.step) : value;
}

/**
 * Compares line by line; the first line on which they differ decides.
 * Returns -1 if `a` goes first, 1 if `b` does, 0 for a tie.
 *
 * @example
 * const order = [{ lowest: "hours", step: 8 }, { lowest: "shifts" }];
 * compareFacts(order, { hours: 16, shifts: 3 }, { hours: 12, shifts: 2 });
 * // 1: the hours tie within a step, so fewer shifts puts `b` first
 */
export function compareFacts<F>(order: Criterion<F>[], a: F, b: F) {
  for (const criterion of order) {
    const x = computeKey(criterion, a);
    const y = computeKey(criterion, b);
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}
