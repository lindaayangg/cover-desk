import { getDb } from "@/lib/db";
import { createLeaveRepo } from "@/src/leave/repo";
import { InvalidLeaveError, createLeave } from "@/src/leave/service";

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
    const created = await createLeave(createLeaveRepo(getDb()), body as Record<string, unknown>);
    return Response.json(created, { status: 201 });
  } catch (e) {
    if (e instanceof InvalidLeaveError) {
      return Response.json({ errors: e.errors }, { status: 400 });
    }
    throw e;
  }
}
