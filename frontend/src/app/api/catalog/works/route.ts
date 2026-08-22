import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("query")?.trim();
  const suffix = query ? "?query=" + encodeURIComponent(query) : "";
  const { data, status } = await backendRequest("/api/catalog/works" + suffix);
  return NextResponse.json(data, { status });
}
