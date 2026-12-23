import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { authCookieOptions, sessionCookieName } from "@/lib/api/config";

type AuthResponse = {
  user?: { experienceLevel?: string; roles?: string[] };
  token?: string;
  expiresInSeconds?: number;
  error?: string;
};

export async function POST(request: Request) {
  const { remember, ...payload } = await request.json();
  const { data, status } = await backendRequest<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (status >= 400 || !data.token) return NextResponse.json(data, { status });

  const session = await backendRequest<{ user?: { isOwner?: boolean } }>("/api/auth/me", {
    headers: { Authorization: "Bearer " + data.token },
  });
  const nextResponse = NextResponse.json({ user: session.data.user ?? data.user });
  nextResponse.cookies.set(
    sessionCookieName,
    data.token,
    authCookieOptions(remember ? data.expiresInSeconds : undefined),
  );
  return nextResponse;
}
