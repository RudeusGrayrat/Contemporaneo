import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash } from "node:crypto";
import { authCookieOptions, sessionCookieName } from "@/lib/api/config";
import { backendRequest } from "@/lib/api/backend";
import { returnPath } from "@/lib/returnPath";

const key = "ct_google_flow";
const options = { ...authCookieOptions(600), path: "/api/auth/google" };
const random = () => randomBytes(32).toString("base64url");
type Flow = { state: string; verifier: string; next: string; link: boolean; until: number };
type Auth = { token?: string; expiresInSeconds?: number; ok?: boolean; user?: { experienceLevel: string } };

export async function GET(req: NextRequest, { params }: { params: Promise<{ step: string }> }) {
  const { step } = await params;
  const { data } = await backendRequest<{ google?: { clientId: string; redirectUri: string } }>(
    "/api/auth/options",
  );
  const google = data.google;
  if (!google) return NextResponse.json({ error: "Google todavía no está configurado." }, { status: 503 });
  const origin = new URL(google.redirectUri).origin;
  const go = (path: string) => {
    const r = NextResponse.redirect(new URL(path, origin));
    r.headers.set("Cache-Control", "no-store");
    r.headers.set("Referrer-Policy", "no-referrer");
    r.cookies.set(key, "", { ...options, maxAge: 0 });
    return r;
  };
  const query = req.nextUrl.searchParams;
  const session = req.cookies.get(sessionCookieName)?.value;
  if (step === "start") {
    const flow: Flow = {
      state: random(),
      verifier: random(),
      next: returnPath(query.get("next")),
      link: query.get("link") === "1" && !!session,
      until: Date.now() + 600000,
    };
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({
      client_id: google.clientId,
      redirect_uri: google.redirectUri,
      scope: "openid email profile",
      response_type: "code",
      state: flow.state,
      prompt: "select_account",
      code_challenge_method: "S256",
      code_challenge: createHash("sha256").update(flow.verifier).digest("base64url"),
    }).toString();
    const r = NextResponse.redirect(url);
    r.cookies.set(key, JSON.stringify(flow), options);
    r.headers.set("Cache-Control", "no-store");
    return r;
  }
  if (step !== "callback") return new NextResponse(null, { status: 404 });
  let flow: Flow;
  try {
    flow = JSON.parse(req.cookies.get(key)?.value || "");
  } catch {
    return go("/login?google=expired");
  }
  if (!flow?.state || flow.state !== query.get("state") || !(flow.until > Date.now()))
    return go("/login?google=expired");
  const next = returnPath(flow.next);
  const fail = (reason: string) =>
    go(
      flow.link
        ? "/mi-cuenta?google=" + reason
        : "/login?google=" + reason + "&next=" + encodeURIComponent(next),
    );
  if (!query.get("code")) return fail("cancelled");
  if (flow.link && !session) return fail("expired");
  const result = await backendRequest<Auth>(flow.link ? "/api/auth/google/link" : "/api/auth/google", {
    method: "POST",
    headers: flow.link ? { Authorization: "Bearer " + session } : {},
    body: JSON.stringify({ code: query.get("code"), verifier: flow.verifier }),
  });
  if (result.status >= 400) return fail(result.status === 409 ? "conflict" : "expired");
  if (flow.link) return go("/mi-cuenta?google=linked");
  if (!result.data.token) return fail("expired");
  const r = go(next);
  r.cookies.set(sessionCookieName, result.data.token, authCookieOptions(result.data.expiresInSeconds));
  return r;
}
