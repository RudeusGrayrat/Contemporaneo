import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendUrl, sessionCookieName } from "@/lib/api/config";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ assetId: string }> },
) {
  const { assetId } = await params;
  const token = (await cookies()).get(sessionCookieName)?.value;
  const headers: HeadersInit = token ? { Authorization: "Bearer " + token } : {};

  let response: Response;
  try {
    response = await fetch(
      backendUrl + "/api/playback/assets/" + encodeURIComponent(assetId),
      { headers, cache: "no-store" },
    );
  } catch {
    return NextResponse.json(
      { error: "Backend no disponible para cargar la partitura." },
      { status: 503 },
    );
  }

  if (!response.ok) {
    const payload = await response.text();
    return new NextResponse(payload, {
      status: response.status,
      headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" },
    });
  }

  const forwardedHeaders = new Headers();
  for (const name of ["content-type", "content-length", "content-disposition", "cache-control"]) {
    const value = response.headers.get(name);
    if (value) forwardedHeaders.set(name, value);
  }
  forwardedHeaders.set("X-Content-Type-Options", "nosniff");

  return new NextResponse(response.body, {
    status: response.status,
    headers: forwardedHeaders,
  });
}
