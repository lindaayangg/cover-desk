"use client";

import { useState } from "react";
import { LeavePanel } from "@/components/LeavePanel";
import { planIndex, type Operation } from "@/domain/plan";
import { buildGrid } from "@/components/schedule-grid";
import type { Schedule } from "@/types/schedule";

const LEAVE_LABEL = {
  vacation: "VAC",
  unpaid_sick: "SICK",
  paid_sick: "SICK",
  bereavement: "BRV",
  off: "OFF",
  other: "LV",
} as const;

function heading(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function isWeekend(date: string) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
}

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
  const { days, rows } = buildGrid(schedule);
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
                  {heading(day)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ staff, cells }) => (
              <tr key={staff.id}>
                <th scope="row">{staff.name}</th>
                {cells.map((cell, i) => (
                  <td
                    key={days[i]}
                    className={[
                      isWeekend(days[i]) ? "weekend" : "",
                      cell.uncovered ? "uncovered" : "",
                      cell.leave && planIndex(cell.leave) !== null
                        ? "planned"
                        : "",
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
                      {cell.shiftCodes.map((code) => (
                        <div key={code}>{code}</div>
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
        <LeavePanel
          key={`${selected.staffId}-${selected.date}`}
          staff={selectedRow.staff}
          date={selected.date}
          leave={selectedCell.leave}
          planIndex={selectedCell.leave && planIndex(selectedCell.leave)}
          onAdd={onAdd}
          onDiscard={onDiscard}
          leaveTypes={leaveTypes}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
