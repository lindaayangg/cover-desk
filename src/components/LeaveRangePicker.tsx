"use client";

import { useState } from "react";
import { formatLongDate } from "@/components/format";
import { addDays } from "@/lib/dates";

// Saturday first, matching the schedule's week.
const WEEKDAYS = ["S", "S", "M", "T", "W", "T", "F"];
const WEEK_START = 6;

const monthStart = (date: string) => `${date.slice(0, 8)}01`;

function shiftMonth(first: string, delta: number) {
  const d = new Date(`${first}T00:00:00Z`);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + delta, 1))
    .toISOString()
    .slice(0, 10);
}

const monthLabel = (first: string) =>
  new Date(`${first}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

// Blanks to line up the first day, then every date in the month.
function monthCells(first: string) {
  const d = new Date(`${first}T00:00:00Z`);
  const lead = (d.getUTCDay() - WEEK_START + 7) % 7;
  const length = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
  ).getUTCDate();
  return [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length }, (_, i) => addDays(first, i)),
  ];
}

// Picks the last day away; the first day is fixed by the cell that was clicked.
export function LeaveRangePicker({
  start,
  end,
  onChange,
}: {
  start: string;
  end: string;
  onChange: (end: string) => void;
}) {
  const [month, setMonth] = useState(monthStart(start));

  return (
    <div className="picker">
      <div className="picker-head">
        <button
          type="button"
          className="picker-nav"
          aria-label="Previous month"
          disabled={month <= monthStart(start)}
          onClick={() => setMonth(shiftMonth(month, -1))}
        >
          ‹
        </button>
        <strong>{monthLabel(month)}</strong>
        <button
          type="button"
          className="picker-nav"
          aria-label="Next month"
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          ›
        </button>
      </div>
      <div className="picker-grid" role="group" aria-label="Last day away">
        {WEEKDAYS.map((day, i) => (
          <span key={i} className="picker-dow" aria-hidden>
            {day}
          </span>
        ))}
        {monthCells(month).map((date, i) =>
          date === null ? (
            <span key={`blank-${i}`} />
          ) : (
            <button
              key={date}
              type="button"
              className="picker-day"
              disabled={date < start}
              data-edge={date === start || date === end}
              data-in-range={date > start && date < end}
              aria-pressed={date === end}
              aria-label={formatLongDate(date)}
              onClick={() => onChange(date)}
            >
              {Number(date.slice(8))}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
