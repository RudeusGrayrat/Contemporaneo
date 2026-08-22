import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

async function token() {
  return (await cookies()).get(sessionCookieName)?.value;
}

export async function GET() {
  const sessionToken = await token();
  if (!sessionToken) return NextResponse.json({ error: "Sesion requerida." }, { status: 401 });
  const { data, status } = await backendRequest("/api/creator/catalog/works", {
    headers: { Authorization: "Bearer " + sessionToken },
  });
  return NextResponse.json(data, { status });
}

export async function POST(request: Request) {
  const sessionToken = await token();
  if (!sessionToken) return NextResponse.json({ error: "Sesion requerida." }, { status: 401 });
  const payload = await request.json();
  const { data, status } = await backendRequest("/api/creator/catalog/works", {
    method: "POST",
    headers: { Authorization: "Bearer " + sessionToken },
    body: JSON.stringify(payload),
  });
  return NextResponse.json(data, { status });
}
