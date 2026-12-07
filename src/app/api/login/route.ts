import { NextResponse } from "next/server";
import {
  checkPassword,
  computeSessionToken,
  SESSION_COOKIE,
} from "@/server/services/auth";

const redirect = (location: string) =>
  new NextResponse(null, { status: 303, headers: { Location: location } });

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const password = form?.get("password");
  if (typeof password !== "string" || !checkPassword(password)) {
    return redirect("/login?error=1");
  }

  const response = redirect("/");
  // No maxAge or expires: the browser drops the cookie when it closes.
  response.cookies.set(SESSION_COOKIE, computeSessionToken(password), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
  return response;
}
