import { approvePlan } from "@/server/services/plan";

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

  const { date, plan } = body as Record<string, unknown>;
  const result = await approvePlan(date, plan);
  if (!result.ok) {
    return Response.json({ errors: result.errors }, { status: result.status });
  }
  return Response.json({
    applied: result.applied,
    uncovered: result.uncovered,
  });
}
