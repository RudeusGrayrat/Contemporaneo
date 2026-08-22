import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const token = (await cookies()).get(sessionCookieName)?.value;
  const headers: HeadersInit = token ? { Authorization: "Bearer " + token } : {};
  const edition = new URL(request.url).searchParams.get("edition");
  const query = edition ? "?edition=" + encodeURIComponent(edition) : "";
  const path = "/api/playback/works/" + encodeURIComponent(slug) + "/manifest" + query;
  const { data, status } = await backendRequest(path, { headers });
  return NextResponse.json(data, { status });
}
