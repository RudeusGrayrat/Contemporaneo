import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

async function forward(method: "GET" | "POST" | "DELETE", request?: Request) {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return NextResponse.json({ error: "Inicia sesion para guardar favoritos." }, { status: 401 });
  const { data, status } = await backendRequest("/api/favorites", {
    method,
    headers: { Authorization: `Bearer ${token}` },
    ...(request ? { body: JSON.stringify(await request.json()) } : {}),
  });
  return NextResponse.json(data, { status });
}
export function GET() { return forward("GET"); }
export function POST(request: Request) { return forward("POST", request); }
export function DELETE(request: Request) { return forward("DELETE", request); }
