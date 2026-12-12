import { NextRequest, NextResponse } from "next/server";

const sessionCookieName = "contemporaneo_session";
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("Missing required environment variable: JWT_SECRET");

const protectedRoutes = ["/mi-cuenta", "/studio"];
const adminRoutes = ["/admin"];

function base64UrlToBytes(value: string) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function base64UrlToJson<T>(value: string): T {
  const bytes = base64UrlToBytes(value);
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}

async function verifyJwt(token: string) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const header = base64UrlToJson<{ alg: string; typ: string }>(encodedHeader);
  if (header.alg !== "HS256" || header.typ !== "JWT") return null;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(jwtSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );

  const isValid = await crypto.subtle.verify(
    "HMAC",
    key,
    base64UrlToBytes(encodedSignature),
    new TextEncoder().encode(`${encodedHeader}.${encodedPayload}`),
  );

  if (!isValid) return null;

  const payload = base64UrlToJson<{ sub: string; roles: string[]; exp?: number }>(encodedPayload);
  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;

  return payload;
}

function matches(pathname: string, routes: string[]) {
  return routes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsAuth = matches(pathname, protectedRoutes) || matches(pathname, adminRoutes);
  if (!needsAuth) return NextResponse.next();

  const token = request.cookies.get(sessionCookieName)?.value;
  let payload: Awaited<ReturnType<typeof verifyJwt>> = null;
  try {
    payload = token ? await verifyJwt(token) : null;
  } catch {
    payload = null;
  }

  if (!payload) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (matches(pathname, adminRoutes) && !payload.roles?.includes("admin")) {
    return NextResponse.redirect(new URL("/mi-cuenta", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/mi-cuenta/:path*", "/studio/:path*", "/admin/:path*"],
};
