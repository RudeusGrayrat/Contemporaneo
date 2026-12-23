import { NextRequest, NextResponse } from "next/server";

import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";

const protectedRoutes = ["/mi-cuenta", "/studio"];
const adminRoutes = ["/admin"];

async function getSessionUser(token: string) {
  const { status, data } = await backendRequest<{ user?: { roles: string[] } }>("/api/auth/me", {
    headers: { Authorization: "Bearer " + token },
    signal: AbortSignal.timeout(5000),
  });
  if (status === 401 || status === 403) return null;
  if (status !== 200 || !data.user) throw new Error("Sesión no disponible");
  return data.user;
}

function matches(pathname: string, routes: string[]) {
  return routes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsAuth = matches(pathname, protectedRoutes) || matches(pathname, adminRoutes);
  if (!needsAuth) return NextResponse.next();

  const token = request.cookies.get(sessionCookieName)?.value;
  let user: Awaited<ReturnType<typeof getSessionUser>> = null;
  try {
    user = token ? await getSessionUser(token) : null;
  } catch {
    return new NextResponse("No se pudo comprobar tu sesión. Inténtalo de nuevo.", { status: 503 });
  }

  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (matches(pathname, adminRoutes) && !user.roles?.includes("admin")) {
    return NextResponse.redirect(new URL("/mi-cuenta", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/mi-cuenta/:path*", "/studio/:path*", "/admin/:path*"],
};
