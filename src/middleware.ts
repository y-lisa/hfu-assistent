import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  computeGateToken,
  GATE_COOKIE_NAME,
  timingSafeEqualHex,
} from "@/lib/gate-crypto";

const PUBLIC_API_PREFIXES = ["/api/inngest", "/api/uploadthing"];

function isPublicApi(pathname: string): boolean {
  if (pathname === "/api/gate") return true;
  return PUBLIC_API_PREFIXES.some((p) => pathname.startsWith(p));
}

let cachedPassword: string | null = null;
let cachedToken: string | null = null;

async function getExpectedToken(password: string): Promise<string> {
  if (cachedPassword === password && cachedToken) return cachedToken;
  cachedToken = await computeGateToken(password);
  cachedPassword = password;
  return cachedToken;
}

export async function middleware(request: NextRequest) {
  const password = process.env.APP_GATE_PASSWORD;
  if (!password) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

  if (isPublicApi(pathname)) {
    return NextResponse.next();
  }

  const expected = await getExpectedToken(password);
  const cookie = request.cookies.get(GATE_COOKIE_NAME)?.value;
  const hasAccess = Boolean(cookie && timingSafeEqualHex(cookie, expected));

  if (pathname === "/gate") {
    if (hasAccess) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  if (hasAccess) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Ikke tilgang." }, { status: 401 });
  }

  return NextResponse.redirect(new URL("/gate", request.url));
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
