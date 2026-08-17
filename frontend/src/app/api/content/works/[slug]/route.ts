import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

export async function GET(_request: Request, { params }: { params: { slug: string } }) {
  const token = cookies().get(sessionCookieName)?.value;
  const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};

  const { data, status } = await backendRequest(`/api/content/works/${params.slug}`, { headers });
  return NextResponse.json(data, { status });
}