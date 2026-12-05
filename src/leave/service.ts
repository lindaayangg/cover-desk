import { isId } from "@/lib/ids";
import { parseLeave } from "./parse";
import type { LeaveRepo } from "./repo";

export class InvalidLeaveError extends Error {
  constructor(readonly errors: string[]) {
    super(errors.join("; "));
  }
}

export class LeaveNotFoundError extends Error {
  constructor(id: number) {
    super(`Leave ${id} does not exist`);
  }
}

export async function createLeave(
  repo: Pick<LeaveRepo, "insert">,
  input: Record<string, unknown>,
) {
  const parsed = parseLeave(input);
  if (!parsed.ok) throw new InvalidLeaveError(parsed.errors);
  return repo.insert(parsed.value);
}

export async function removeLeave(repo: Pick<LeaveRepo, "remove">, id: unknown) {
  if (!isId(id)) throw new InvalidLeaveError(["Not a valid id"]);
  const removed = await repo.remove(id);
  if (!removed) throw new LeaveNotFoundError(id);
  return removed;
}
