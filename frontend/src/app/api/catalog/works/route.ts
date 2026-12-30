import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";

export async function GET(request: Request) {
  const incoming = new URL(request.url).searchParams;
  const params = new URLSearchParams();
  for (const key of ["query", "instrument", "level", "accessTier", "tag", "page", "pageSize"] as const) {
    const val = incoming.get(key)?.trim();
    if (val) params.set(key, val);
  }
  const suffix = params.toString() ? "?" + params.toString() : "";
  const { data, status } = await backendRequest("/api/catalog/works" + suffix);
  return NextResponse.json(data, { status });
}
