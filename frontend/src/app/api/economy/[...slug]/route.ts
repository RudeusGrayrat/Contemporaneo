import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

type Context = { params: Promise<{ slug: string[] }> };

async function forward(request: Request, context: Context) {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) {
    return NextResponse.json({ error: "Inicia sesión para realizar esta acción." }, { status: 401 });
  }
  const { slug } = await context.params;
  const path = slug.map(encodeURIComponent).join("/");
  const hasBody = request.method === "POST" || request.method === "PATCH";
  const rawText = hasBody ? await request.text() : "";
  const { data, status } = await backendRequest(`/api/economy/${path}`, {
    method: request.method,
    headers: { Authorization: `Bearer ${token}` },
    ...(hasBody && rawText ? { body: rawText } : {}),
  });
  return NextResponse.json(data, { status });
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const DELETE = forward;
