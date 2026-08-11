import { NextResponse } from "next/server";
import { sessionCookieName } from "@/lib/api/config";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(sessionCookieName);
  return response;
}
