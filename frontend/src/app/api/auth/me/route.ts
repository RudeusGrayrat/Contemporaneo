import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

export async function GET() {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return NextResponse.json({ user: null, error: "Sesion requerida." }, { status: 401 });

  const { data, status } = await backendRequest("/api/auth/me", {
    headers: { Authorization: "Bearer " + token },
  });

  return NextResponse.json(data, { status });
}
