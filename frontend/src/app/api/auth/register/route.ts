import { NextResponse } from "next/server";
import { authCookieOptions, backendUrl, sessionCookieName } from "@/lib/api/config";

export async function POST(request: Request) {
  const payload = await request.json();
  const response = await fetch(`${backendUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const data = await response.json();
  if (!response.ok) return NextResponse.json(data, { status: response.status });

  const nextResponse = NextResponse.json({ user: data.user }, { status: 201 });
  nextResponse.cookies.set(sessionCookieName, data.token, authCookieOptions(data.expiresInSeconds));
  return nextResponse;
}
