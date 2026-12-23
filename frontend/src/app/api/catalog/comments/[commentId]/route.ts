import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ commentId: string }> },
) {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return NextResponse.json({ error: "Sesión requerida." }, { status: 401 });
  const { commentId } = await params;
  const { data, status } = await backendRequest(
    "/api/catalog/comments/" + encodeURIComponent(commentId),
    {
      method: "DELETE",
      headers: { Authorization: "Bearer " + token },
    },
  );
  return NextResponse.json(data, { status });
}
