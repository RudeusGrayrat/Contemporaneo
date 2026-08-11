import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendUrl, sessionCookieName } from "@/lib/api/config";

export async function GET(_request: Request, { params }: { params: { slug: string } }) {
  const token = cookies().get(sessionCookieName)?.value;
  const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};

  const response = await fetch(`${backendUrl}/api/content/works/${params.slug}`, {
    headers,
    cache: "no-store",
  });

  const data = await response.json();
  return NextResponse.json(data, { status: response.status });
}