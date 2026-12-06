import { isId } from "@/lib/ids";
import { deleteShift } from "@/server/db/shift";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const id = Number((await params).id);
  if (!isId(id)) {
    return Response.json({ errors: ["Not a valid id"] }, { status: 400 });
  }
  const removed = await deleteShift(id);
  if (!removed) {
    return Response.json(
      { errors: [`Shift ${id} does not exist`] },
      { status: 404 },
    );
  }
  return Response.json(removed);
}
