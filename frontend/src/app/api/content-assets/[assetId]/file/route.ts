import { NextResponse } from "next/server";
import { backendUrl } from "@/lib/api/config";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ assetId: string }> },
) {
  const { assetId } = await params;
  const search = new URL(request.url).search;

  let response: Response;
  try {
    response = await fetch(
      backendUrl + "/api/content-assets/" + encodeURIComponent(assetId) + "/file" + search,
      { cache: "no-store" },
    );
  } catch {
    return NextResponse.json(
      { error: "Backend no disponible para entregar el archivo." },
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

  const forwarded = new Headers();
  for (const name of ["content-type", "content-length", "content-disposition", "cache-control", "etag"]) {
    const value = response.headers.get(name);
    if (value) forwarded.set(name, value);
  }
  forwarded.set("X-Content-Type-Options", "nosniff");

  return new NextResponse(response.body, {
    status: response.status,
    headers: forwarded,
  });
}
