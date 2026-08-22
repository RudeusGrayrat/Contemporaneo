import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ workId: string }> },
) {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return NextResponse.json({ error: "Sesion requerida." }, { status: 401 });
  const { workId } = await params;
  const { data, status } = await backendRequest(
    "/api/admin/catalog/works/" + encodeURIComponent(workId) + "/publish",
    { method: "PATCH", headers: { Authorization: "Bearer " + token } },
  );
  return NextResponse.json(data, { status });
}
