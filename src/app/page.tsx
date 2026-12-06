import { Desk } from "@/components/Desk";
import { leaveType } from "@/server/db/schema";
import { getSchedule } from "@/server/services/schedule";

export const dynamic = "force-dynamic";

function formatDay(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default async function Home() {
  const today = new Date().toISOString().slice(0, 10);
  const schedule = await getSchedule(today);

  return (
    <main>
      <h1>Cover Desk</h1>
      <p>
        Pay period {formatDay(schedule.start)} – {formatDay(schedule.end)}
      </p>
      <Desk schedule={schedule} leaveTypes={leaveType.enumValues} />
    </main>
  );
}
