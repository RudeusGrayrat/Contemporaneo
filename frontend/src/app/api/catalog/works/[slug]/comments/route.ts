import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const { data, status } = await backendRequest(
    "/api/catalog/works/" + encodeURIComponent(slug) + "/comments",
  );
  return NextResponse.json(data, { status });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return NextResponse.json({ error: "Inicia sesión para comentar." }, { status: 401 });
  const { slug } = await params;
  const payload = await request.json();
  const { data, status } = await backendRequest(
    "/api/catalog/works/" + encodeURIComponent(slug) + "/comments",
    {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
      body: JSON.stringify(payload),
    },
  );
  return NextResponse.json(data, { status });
}
