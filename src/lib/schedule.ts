const DAY_MS = 86_400_000;

// A known period start (a Saturday); every period is a whole number of lengths from it.
const ANCHOR = "2026-11-21";
const PERIOD_DAYS = 14;

function toIso(ms: number) {
  return new Date(ms).toISOString().slice(0, 10);
}

export function scheduleFor(date: string) {
  const days = Math.floor(
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${ANCHOR}T00:00:00Z`)) /
      DAY_MS,
  );
  const startMs =
    Date.parse(`${ANCHOR}T00:00:00Z`) +
    Math.floor(days / PERIOD_DAYS) * PERIOD_DAYS * DAY_MS;
  return { start: toIso(startMs), end: toIso(startMs + (PERIOD_DAYS - 1) * DAY_MS) };
}
