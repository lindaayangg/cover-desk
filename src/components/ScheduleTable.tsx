"use client";

import { useState } from "react";
import { CellPanel } from "@/components/CellPanel";
import { planIndex, type Operation } from "@/domain/plan";
import { isWeekend } from "@/lib/dates";
import { buildGrid, type Cell } from "@/components/schedule-grid";
import type { Schedule } from "@/types/schedule";

const LEAVE_LABEL = {
  vacation: "VAC",
  unpaid_sick: "SICK",
  paid_sick: "SICK",
  bereavement: "BRV",
  off: "OFF",
  other: "LV",
} as const;

function formatHeading(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

const isPlanned = (cell: Cell) =>
  [cell.leave, ...cell.shifts].some((row) => row && planIndex(row) !== null);

export function ScheduleTable({
  schedule,
  leaveTypes,
  onAdd,
  onDiscard,
}: {
  schedule: Schedule;
  leaveTypes: readonly string[];
  onAdd: (operation: Operation) => void;
  onDiscard: (index: number) => void;
}) {
  const { days, rows, open } = buildGrid(schedule);
  const [selected, setSelected] = useState<{
    staffId: number;
    date: string;
  } | null>(null);
  const selectedRow = rows.find((r) => r.staff.id === selected?.staffId);
  const selectedCell =
    selected && selectedRow?.cells[days.indexOf(selected.date)];

  return (
    <>
      <div className="schedule-scroll">
        <table className="schedule">
          <thead>
            <tr>
              <th scope="col">Staff</th>
              {days.map((day) => (
                <th
                  key={day}
                  scope="col"
                  className={isWeekend(day) ? "weekend" : undefined}
                >
                  {formatHeading(day)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {open.some((shifts) => shifts.length > 0) && (
              <tr>
                <th scope="row">Open shifts</th>
                {open.map((shifts, i) => (
                  <td
                    key={days[i]}
                    className={shifts.length > 0 ? "uncovered" : undefined}
                  >
                    {shifts.map((shift) => (
                      <div key={shift.id}>{shift.code}</div>
                    ))}
                  </td>
                ))}
              </tr>
            )}
            {rows.map(({ staff, cells }) => (
              <tr key={staff.id}>
                <th scope="row">{staff.name}</th>
                {cells.map((cell, i) => (
                  <td
                    key={days[i]}
                    className={[
                      isWeekend(days[i]) ? "weekend" : "",
                      cell.uncovered ? "uncovered" : "",
                      isPlanned(cell) ? "planned" : "",
                      selected?.staffId === staff.id &&
                      selected.date === days[i]
                        ? "selected"
                        : "",
                    ]
                      .join(" ")
                      .trim()}
                  >
                    <button
                      type="button"
                      className="cell"
                      aria-label={`${staff.name}, ${days[i]}`}
                      onClick={() =>
                        setSelected({ staffId: staff.id, date: days[i] })
                      }
                    >
                      {cell.shifts.map((shift) => (
                        <div key={shift.id}>{shift.code}</div>
                      ))}
                      {cell.leave && (
                        <div className="leave">
                          {LEAVE_LABEL[cell.leave.type]}
                        </div>
                      )}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected && selectedRow && selectedCell && (
        <CellPanel
          key={`${selected.staffId}-${selected.date}`}
          staff={selectedRow.staff}
          date={selected.date}
          cell={selectedCell}
          shiftTypes={schedule.shiftTypes}
          leaveTypes={leaveTypes}
          onAdd={onAdd}
          onDiscard={onDiscard}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
