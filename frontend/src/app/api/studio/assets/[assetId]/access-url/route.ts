import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ assetId: string }> },
) {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return NextResponse.json({ error: "Sesion requerida." }, { status: 401 });
  const { assetId } = await params;
  const disposition = new URL(request.url).searchParams.get("disposition") === "attachment"
    ? "attachment"
    : "inline";
  const { data, status } = await backendRequest(
    "/api/content-assets/" + encodeURIComponent(assetId) + "/access-url?disposition=" + disposition,
    { headers: { Authorization: "Bearer " + token } },
  );
  return NextResponse.json(data, { status });
}
