import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { authCookieOptions, sessionCookieName } from "@/lib/api/config";

type AuthResponse = {
  user?: unknown;
  token?: string;
  expiresInSeconds?: number;
  error?: string;
};

export async function POST(request: Request) {
  const payload = await request.json();
  console.log("Login payload:", payload);
  const { data, status } = await backendRequest<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  console.log("Login response:", data, "Status:", status);
  if (status >= 400 || !data.token) return NextResponse.json(data, { status });

  const nextResponse = NextResponse.json({ user: data.user });
  nextResponse.cookies.set(sessionCookieName, data.token, authCookieOptions(data.expiresInSeconds));
  return nextResponse;
}
