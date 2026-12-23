import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ workId: string }> },
) {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return NextResponse.json({ error: "Sesión requerida." }, { status: 401 });
  const { workId } = await params;
  const { data, status } = await backendRequest(
    "/api/creator/catalog/works/" + encodeURIComponent(workId) + "/reopen",
    { method: "POST", headers: { Authorization: "Bearer " + token } },
  );
  return NextResponse.json(data, { status });
}
