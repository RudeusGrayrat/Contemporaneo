import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";

export async function GET() {
  const { data, status } = await backendRequest("/api/community/overview");
  return NextResponse.json(data, { status });
}
