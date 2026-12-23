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
  const payload = await request.json();
  const { data, status } = await backendRequest<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (status >= 400 || !data.token) return NextResponse.json(data, { status });

  const nextResponse = NextResponse.json({ user: data.user }, { status: 201 });
  nextResponse.cookies.set(sessionCookieName, data.token, authCookieOptions(data.expiresInSeconds));
  const preferredMode = data.user?.experienceLevel === "professional" ? "pro" : "easy";
  nextResponse.cookies.set("contemporaneo_player_mode", preferredMode, {
    path: "/",
    sameSite: "lax",
    maxAge: data.expiresInSeconds ?? 60 * 60 * 24 * 7,
  });
  return nextResponse;
}
