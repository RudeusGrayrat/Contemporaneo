import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const token = (await cookies()).get(sessionCookieName)?.value;
  const headers: HeadersInit = token ? { Authorization: "Bearer " + token } : {};

  const { data, status } = await backendRequest(
    "/api/content/works/" + encodeURIComponent(slug),
    { headers },
  );
  return NextResponse.json(data, { status });
}
