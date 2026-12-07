import { type NextRequest, NextResponse } from "next/server";
import { isSessionValid, SESSION_COOKIE } from "@/server/services/auth";

export function proxy(request: NextRequest) {
  if (isSessionValid(request.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next();
  }
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json(
      { errors: ["You are signed out. Sign in again; nothing was saved."] },
      { status: 401 },
    );
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

// Everything is private unless listed here, so new routes are covered by default.
export const config = {
  matcher: [
    "/((?!login$|api/login$|api/health$|_next/static|_next/image|icon.svg$).*)",
  ],
};
