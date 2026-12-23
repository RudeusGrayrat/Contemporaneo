import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  const token = (await cookies()).get(sessionCookieName)?.value;
  const headers: HeadersInit = token ? { Authorization: "Bearer " + token } : {};
  const { data, status } = await backendRequest(
    "/api/profile/public/" + encodeURIComponent(username),
    { headers },
  );
  return NextResponse.json(data, { status });
}
