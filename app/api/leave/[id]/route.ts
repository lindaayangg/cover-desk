import { getDb } from "@/lib/db";
import { createLeaveRepo } from "@/src/leave/repo";
import {
  InvalidLeaveError,
  LeaveNotFoundError,
  removeLeave,
} from "@/src/leave/service";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const removed = await removeLeave(createLeaveRepo(getDb()), Number(id));
    return Response.json(removed);
  } catch (e) {
    if (e instanceof InvalidLeaveError) {
      return Response.json({ errors: e.errors }, { status: 400 });
    }
    if (e instanceof LeaveNotFoundError) {
      return Response.json({ errors: [e.message] }, { status: 404 });
    }
    throw e;
  }
}
