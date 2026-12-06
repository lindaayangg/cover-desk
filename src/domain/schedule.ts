const DAY_MS = 86_400_000;

// A known period start (a Saturday); every period is a whole number of lengths from it.
const ANCHOR = "2026-11-21";
const PERIOD_DAYS = 14;

function toIso(ms: number) {
  return new Date(ms).toISOString().slice(0, 10);
}

function computeWindow(date: string, length: number) {
  const days = Math.floor(
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${ANCHOR}T00:00:00Z`)) /
      DAY_MS,
  );
  const startMs =
    Date.parse(`${ANCHOR}T00:00:00Z`) +
    Math.floor(days / length) * length * DAY_MS;
  return { start: toIso(startMs), end: toIso(startMs + (length - 1) * DAY_MS) };
}

export const computePayPeriod = (date: string) =>
  computeWindow(date, PERIOD_DAYS);

// Saturday to Friday. A period is exactly two of these.
export const computeWeek = (date: string) => computeWindow(date, 7);
