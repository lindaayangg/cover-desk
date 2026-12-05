import { getDb } from "@/lib/db";
import { createShiftRepo } from "@/src/shift/repo";
import {
  InvalidShiftError,
  removeShift,
  ShiftNotFoundError,
} from "@/src/shift/service";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const removed = await removeShift(createShiftRepo(getDb()), Number(id));
    return Response.json(removed);
  } catch (e) {
    if (e instanceof InvalidShiftError) {
      return Response.json({ errors: e.errors }, { status: 400 });
    }
    if (e instanceof ShiftNotFoundError) {
      return Response.json({ errors: [e.message] }, { status: 404 });
    }
    throw e;
  }
}
