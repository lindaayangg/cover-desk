import { getDb } from "@/lib/db";
import { createShiftRepo } from "@/src/shift/repo";
import { assignShift, InvalidShiftError } from "@/src/shift/service";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ errors: ["Body must be JSON"] }, { status: 400 });
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return Response.json({ errors: ["Body must be an object"] }, { status: 400 });
  }

  try {
    const created = await assignShift(createShiftRepo(getDb()), body as Record<string, unknown>);
    return Response.json(created, { status: 201 });
  } catch (e) {
    if (e instanceof InvalidShiftError) {
      return Response.json({ errors: e.errors }, { status: 400 });
    }
    throw e;
  }
}
