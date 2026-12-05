import { getSchedule, InvalidScheduleError } from "@/server/services/schedule";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const date =
    new URL(request.url).searchParams.get("date") ??
    new Date().toISOString().slice(0, 10);

  try {
    return Response.json(await getSchedule(date));
  } catch (e) {
    if (e instanceof InvalidScheduleError) {
      return Response.json({ errors: e.errors }, { status: 400 });
    }
    throw e;
  }
}
