export function isId(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1;
}
