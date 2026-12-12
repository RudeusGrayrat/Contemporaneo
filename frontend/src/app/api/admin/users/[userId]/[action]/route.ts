import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

export async function PATCH(_request: Request, { params }: { params: Promise<{ userId: string; action: string }> }) {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return NextResponse.json({ error: "Sesion requerida." }, { status: 401 });
  const { userId, action } = await params;
  if (!["member", "creator"].includes(action)) return NextResponse.json({ error: "Accion no disponible." }, { status: 404 });
  const { data, status } = await backendRequest(`/api/admin/users/${encodeURIComponent(userId)}/${action}`, { method: "PATCH", headers: { Authorization: `Bearer ${token}` } });
  return NextResponse.json(data, { status });
}
