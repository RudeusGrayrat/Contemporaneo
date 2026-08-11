export const backendUrl = process.env.BACKEND_URL || "http://localhost:4001";
export const sessionCookieName = "contemporaneo_session";
export const jwtSecret = process.env.JWT_SECRET || "dev-secret-change-me-before-production";

export function authCookieOptions(maxAge?: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
