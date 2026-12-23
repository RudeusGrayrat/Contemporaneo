import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

type Context = { params: Promise<{ slug: string; editionId: string; action?: string[] }> };
async function forward(request: Request, context: Context) {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return NextResponse.json({ error: "Sesion requerida." }, { status: 401 });
  const { slug, editionId, action = [] } = await context.params;
  const valid =
    (request.method === "GET" && action.length === 0) ||
    (request.method === "PUT" && action.join("/") === "progress") ||
    (request.method === "POST" && (action.join("/") === "annotations" || action.join("/") === "loops")) ||
    (request.method === "DELETE" && action.length === 2 && (action[0] === "annotations" || action[0] === "loops"));
  if (!valid) return NextResponse.json({ error: "Ruta no encontrada." }, { status: 404 });
  const path = [slug, editionId, ...action].map(encodeURIComponent).join("/");
  const body = request.method === "POST" || request.method === "PUT" ? JSON.stringify(await request.json()) : undefined;
  const { data, status } = await backendRequest(`/api/study/${path}`, { method: request.method, headers: { Authorization: `Bearer ${token}` }, body });
  return NextResponse.json(data, { status });
}
export const GET = forward;
export const PUT = forward;
export const POST = forward;
export const DELETE = forward;
