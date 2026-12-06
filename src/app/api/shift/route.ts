import { insertShift } from "@/server/db/shift";
import { parseShift } from "@/server/services/shift";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ errors: ["Body must be JSON"] }, { status: 400 });
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return Response.json(
      { errors: ["Body must be an object"] },
      { status: 400 },
    );
  }

  const parsed = parseShift(body as Record<string, unknown>);
  if (!parsed.ok) {
    return Response.json({ errors: parsed.errors }, { status: 400 });
  }
  const created = await insertShift(parsed.value);
  return Response.json(created, { status: 201 });
}
