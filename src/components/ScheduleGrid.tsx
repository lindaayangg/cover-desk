"use client";

import { useMemo } from "react";
import { findLeave } from "@/domain/gaps";
import { datesBetween } from "@/lib/dates";
import { cellKey, type CellItem } from "@/components/cells";
import {
  EMPLOYMENT_LABELS,
  LEAVE_LABELS,
  formatDayNumber,
  formatLongDate,
  formatShortDate,
  formatWeekday,
  isWeekend,
  shiftTimes,
} from "@/components/format";
import type { Schedule } from "@/types/schedule";

export type CellRef = { staffId: number; date: string };

const STATE_LABELS: Record<CellItem["state"], string> = {
  normal: "",
  gap: "Needs cover",
  unassigned: "Unassigned",
  planned: "Planned",
};

export function ScheduleGrid({
  schedule,
  cells,
  open,
  selected,
  onSelect,
}: {
  schedule: Schedule;
  cells: Map<string, CellItem[]>;
  // Shifts nobody was ever on, by date.
  open: Map<string, CellItem[]>;
  selected: CellRef | null;
  onSelect: (cell: CellRef, rect: DOMRect) => void;
}) {
  const days = useMemo(
    () => datesBetween(schedule.start, schedule.end),
    [schedule.start, schedule.end],
  );
  const staff = useMemo(
    () => [...schedule.staff].sort((a, b) => a.name.localeCompare(b.name)),
    [schedule.staff],
  );
  const typeById = useMemo(
    () => new Map(schedule.shiftTypes.map((t) => [t.id, t])),
    [schedule.shiftTypes],
  );

  return (
    <table className="grid">
      <caption className="sr-only">
        Schedule from {formatShortDate(schedule.start)} to{" "}
        {formatShortDate(schedule.end)}. Select a cell to edit it.
      </caption>
      <thead>
        <tr>
          <th scope="col" className="grid-corner">
            Staff
          </th>
          {days.map((date) => (
            <th
              key={date}
              scope="col"
              className="grid-day"
              data-weekend={isWeekend(date)}
              data-week-start={formatWeekday(date) === "Sat"}
            >
              <span>{formatWeekday(date)}</span>
              <strong>{formatDayNumber(date)}</strong>
              {(date === schedule.start || formatDayNumber(date) === "1") && (
                <small>{formatShortDate(date).split(" ")[0]}</small>
              )}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {open.size > 0 && (
          <tr>
            <th scope="row" className="grid-staff">
              <span>Open shifts</span>
              <small>Nobody assigned</small>
            </th>
            {days.map((date) => (
              <td
                key={date}
                data-weekend={isWeekend(date)}
                data-week-start={formatWeekday(date) === "Sat"}
              >
                <div className="cell">
                  {(open.get(date) ?? []).map((item) => {
                    const type = typeById.get(item.shift.shiftTypeId)!;
                    return (
                      <span
                        key={item.shift.id}
                        className="shift"
                        data-state="unassigned"
                        data-station={type.stationCode}
                      >
                        <strong>{type.code}</strong>
                        <span>{shiftTimes(type)}</span>
                        <em>Open</em>
                      </span>
                    );
                  })}
                </div>
              </td>
            ))}
          </tr>
        )}
        {staff.map((person) => (
          <tr key={person.id}>
            <th scope="row" className="grid-staff">
              <span>{person.name}</span>
              <small>{EMPLOYMENT_LABELS[person.employmentType]}</small>
            </th>
            {days.map((date) => {
              const items = cells.get(cellKey(person.id, date)) ?? [];
              const leave = findLeave(schedule.leave, person.id, date);
              const isSelected =
                selected?.staffId === person.id && selected.date === date;
              const summary = [
                ...items.map((item) => {
                  const type = typeById.get(item.shift.shiftTypeId)!;
                  return `${type.code} ${shiftTimes(type)} ${STATE_LABELS[item.state]}`.trim();
                }),
                leave ? LEAVE_LABELS[leave.type] : "",
              ]
                .filter(Boolean)
                .join(", ");

              return (
                <td
                  key={date}
                  data-weekend={isWeekend(date)}
                  data-week-start={formatWeekday(date) === "Sat"}
                  data-selected={isSelected}
                >
                  <button
                    type="button"
                    className="cell"
                    aria-label={`${person.name}, ${formatLongDate(date)}: ${summary || "empty"}`}
                    aria-haspopup="dialog"
                    onClick={(e) =>
                      onSelect(
                        { staffId: person.id, date },
                        e.currentTarget.getBoundingClientRect(),
                      )
                    }
                  >
                    {items.map((item) => {
                      const type = typeById.get(item.shift.shiftTypeId)!;
                      return (
                        <span
                          key={item.shift.id}
                          className="shift"
                          data-state={item.state}
                          data-station={type.stationCode}
                        >
                          <strong>{type.code}</strong>
                          <span>{shiftTimes(type)}</span>
                          {item.state !== "normal" && (
                            <em>{STATE_LABELS[item.state]}</em>
                          )}
                        </span>
                      );
                    })}
                    {leave && (
                      <span className="leave" data-planned={leave.id < 0}>
                        {LEAVE_LABELS[leave.type]}
                      </span>
                    )}
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
