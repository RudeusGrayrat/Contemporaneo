import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendUrl, sessionCookieName } from "@/lib/api/config";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ editionId: string }> },
) {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return NextResponse.json({ error: "Sesion requerida." }, { status: 401 });
  const { editionId } = await params;
  const contentType = request.headers.get("content-type");
  if (!contentType?.toLowerCase().startsWith("multipart/form-data;")) {
    return NextResponse.json({ error: "La carga debe usar multipart/form-data." }, { status: 415 });
  }

  let response: Response;
  try {
    const init: RequestInit & { duplex: "half" } = {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": contentType,
      },
      body: request.body,
      duplex: "half",
      cache: "no-store",
    };
    response = await fetch(
      backendUrl + "/api/creator/catalog/editions/" + encodeURIComponent(editionId) + "/versions",
      init,
    );
  } catch {
    return NextResponse.json({ error: "Backend no disponible para procesar la carga." }, { status: 503 });
  }

  const payload = await response.text();
  return new NextResponse(payload, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" },
  });
}
