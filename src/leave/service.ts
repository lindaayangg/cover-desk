import { parseLeave } from "./parse";
import type { LeaveRepo } from "./repo";

export class InvalidLeaveError extends Error {
  constructor(readonly errors: string[]) {
    super(errors.join("; "));
  }
}

export async function markLeave(
  repo: Pick<LeaveRepo, "insert">,
  input: Record<string, unknown>,
) {
  const parsed = parseLeave(input);
  if (!parsed.ok) throw new InvalidLeaveError(parsed.errors);
  return repo.insert(parsed.value);
}
