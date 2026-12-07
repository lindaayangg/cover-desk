import Link from "next/link";
import { Desk } from "@/components/Desk";
import { formatFullDate } from "@/components/format";
import { Logo } from "@/components/Logo";
import { PendingLabel } from "@/components/PendingLabel";
import { addDays, isCalendarDate } from "@/lib/dates";
import { getSchedule, InvalidScheduleError } from "@/server/services/schedule";

export const dynamic = "force-dynamic";

const today = () => new Date().toISOString().slice(0, 10);

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date } = await searchParams;
  const schedule = await getSchedule(
    isCalendarDate(date) ? date : today(),
  ).catch((e) => {
    if (e instanceof InvalidScheduleError) return getSchedule(today());
    throw e;
  });
  const previous = addDays(schedule.start, -1);
  const next = addDays(schedule.end, 1);

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <Logo />
          <div>
            <h1>Cover Desk</h1>
            <p>Imaging department</p>
          </div>
        </div>
        <nav className="period" aria-label="Pay period">
          <Link
            prefetch={false}
            href={`/?date=${previous}`}
            aria-label="Previous period"
          >
            <PendingLabel>‹</PendingLabel>
          </Link>
          <span>
            {formatFullDate(schedule.start)} – {formatFullDate(schedule.end)}
          </span>
          <Link
            prefetch={false}
            href={`/?date=${next}`}
            aria-label="Next period"
          >
            <PendingLabel>›</PendingLabel>
          </Link>
          <Link prefetch={false} href="/" className="today">
            <PendingLabel>Today</PendingLabel>
          </Link>
        </nav>
        <ul className="legend" aria-label="Legend">
          <li data-kind="leave">Leave</li>
          <li data-kind="gap">Needs cover</li>
          <li data-kind="planned">In the plan</li>
        </ul>
      </header>
      <Desk key={schedule.start} schedule={schedule} />
    </div>
  );
}
