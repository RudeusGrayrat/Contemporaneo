import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendUrl, sessionCookieName } from "@/lib/api/config";
import { gunzip } from "node:zlib";
import { promisify } from "node:util";
import { backendRequest } from "@/lib/api/backend";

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

  let body: BodyInit | null = request.body;
  const headers = new Headers({ Authorization: "Bearer " + token, "Content-Type": contentType });
  if (request.headers.get("X-Score-Compression") === "gzip") {
    const size = Number(request.headers.get("content-length"));
    if (!size || size > 1024 * 1024) {
      return NextResponse.json({ error: "El envío comprimido supera el límite." }, { status: 413 });
    }
    const auth = await backendRequest<{ user?: { permissions?: string[] } }>("/api/auth/me", {
      headers: { Authorization: "Bearer " + token },
    });
    if (!auth.data.user?.permissions?.includes("creator:upload")) {
      return NextResponse.json({ error: "Se requiere acceso de creador." }, { status: auth.status === 200 ? 403 : auth.status });
    }
    try {
      const file = (await request.formData()).get("compressedScore");
      if (!file || typeof file === "string" || !/\.(musicxml|xml)$/i.test(file.name)) throw new Error();
      const xml = await promisify(gunzip)(new Uint8Array(await file.arrayBuffer()), { maxOutputLength: 20 * 1024 * 1024 });
      const form = new FormData();
      form.append("score", new Blob([new Uint8Array(xml)], { type: "application/xml" }), file.name);
      body = form;
      headers.delete("Content-Type");
    } catch {
      return NextResponse.json({ error: "No se pudo descomprimir el MusicXML de hasta 20 MB." }, { status: 400 });
    }
  }
  let response: Response;
  try {
    const init: RequestInit & { duplex: "half" } = {
      method: "POST",
      headers,
      body,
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
