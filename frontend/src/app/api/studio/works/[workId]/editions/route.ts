import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ workId: string }> },
) {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return NextResponse.json({ error: "Sesion requerida." }, { status: 401 });
  const { workId } = await params;
  const payload = await request.json();
  const { data, status } = await backendRequest(
    "/api/creator/catalog/works/" + encodeURIComponent(workId) + "/editions",
    {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
      body: JSON.stringify(payload),
    },
  );
  return NextResponse.json(data, { status });
}