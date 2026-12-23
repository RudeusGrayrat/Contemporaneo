import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

export async function GET() {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return NextResponse.json({ notifications: [], unreadCount: 0 }, { status: 401 });
  const { data, status } = await backendRequest("/api/notifications", {
    headers: { Authorization: "Bearer " + token },
  });
  return NextResponse.json(data, { status });
}

export async function PATCH() {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return NextResponse.json({ error: "Sesión requerida." }, { status: 401 });
  const { data, status } = await backendRequest("/api/notifications/read-all", {
    method: "PATCH",
    headers: { Authorization: "Bearer " + token },
  });
  return NextResponse.json(data, { status });
}
