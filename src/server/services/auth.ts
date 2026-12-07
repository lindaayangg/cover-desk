import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "cover_desk_session";

// Keyed by the password, so changing it signs every browser out and the cookie
// never holds the password itself.
export function computeSessionToken(password: string): string {
  return createHmac("sha256", password)
    .update("cover-desk-session")
    .digest("base64url");
}

// With no password configured nobody gets in, rather than everybody.
export function isSessionValid(token: string | undefined): boolean {
  const password = process.env.APP_PASSWORD;
  if (!password || !token) return false;
  const expected = Buffer.from(computeSessionToken(password));
  const actual = Buffer.from(token);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function checkPassword(input: unknown): boolean {
  return (
    typeof input === "string" && isSessionValid(computeSessionToken(input))
  );
}
