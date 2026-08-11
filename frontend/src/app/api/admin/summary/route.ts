import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendUrl, sessionCookieName } from "@/lib/api/config";

export async function GET() {
  const token = cookies().get(sessionCookieName)?.value;
  if (!token) return NextResponse.json({ error: "Sesion requerida." }, { status: 401 });

  const response = await fetch(`${backendUrl}/api/admin/summary`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  const data = await response.json();
  return NextResponse.json(data, { status: response.status });
}
