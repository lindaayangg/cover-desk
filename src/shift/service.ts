import { isId } from "@/lib/ids";
import { parseShift } from "./parse";
import type { ShiftRepo } from "./repo";

export class InvalidShiftError extends Error {
  constructor(readonly errors: string[]) {
    super(errors.join("; "));
  }
}

export class ShiftNotFoundError extends Error {
  constructor(id: number) {
    super(`Shift ${id} does not exist`);
  }
}

export async function assignShift(
  repo: Pick<ShiftRepo, "insert">,
  input: Record<string, unknown>,
) {
  const parsed = parseShift(input);
  if (!parsed.ok) throw new InvalidShiftError(parsed.errors);
  return repo.insert(parsed.value);
}

export async function removeShift(repo: Pick<ShiftRepo, "remove">, id: unknown) {
  if (!isId(id)) throw new InvalidShiftError(["Not a valid id"]);
  const removed = await repo.remove(id);
  if (!removed) throw new ShiftNotFoundError(id);
  return removed;
}
