export const sessionCookieName = "contemporaneo_session";

export function requireServerEnv(key: string) {
  const value = process.env[key]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

export const backendUrl = requireServerEnv("BACKEND_URL");
export const jwtSecret = requireServerEnv("JWT_SECRET");

export function authCookieOptions(maxAge?: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
