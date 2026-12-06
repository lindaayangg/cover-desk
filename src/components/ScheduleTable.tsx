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

export function ScheduleTable({ schedule }: { schedule: Schedule }) {
  const { days, rows } = buildGrid(schedule);

  return (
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
                  ]
                    .join(" ")
                    .trim()}
                >
                  {cell.shiftCodes.map((code) => (
                    <div key={code}>{code}</div>
                  ))}
                  {cell.leaveType && (
                    <div className="leave">{LEAVE_LABEL[cell.leaveType]}</div>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
