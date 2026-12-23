import { NextRequest, NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";
type Context = { params: Promise<{ action: string }> };
export async function GET(_req: NextRequest, ctx: Context) {
  if ((await ctx.params).action !== "options") return new NextResponse(null, { status: 404 });
  const { data } = await backendRequest<{ google?: unknown; mail?: boolean }>("/api/auth/options");
  return NextResponse.json(
    { google: Boolean(data.google), mail: Boolean(data.mail) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function POST(req: NextRequest, ctx: Context) {
  const { action } = await ctx.params;
  if (!["password","forgot", "reset", "verify", "verify-request"].includes(action))
    return new NextResponse(null, { status: 404 });
  const session = req.cookies.get(sessionCookieName)?.value;
  const { status, data } = await backendRequest("/api/auth/" + action, {
    method: "POST",
    body: JSON.stringify(await req.json()),
    headers: session ? { Authorization: "Bearer " + session } : {},
  });
  const r = NextResponse.json(data, { status });
  if ((action === "password" || action === "reset") && status < 300) r.cookies.delete(sessionCookieName);
  return r;
}
