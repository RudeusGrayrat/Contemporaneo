import { registerAs } from "@nestjs/config";
import { join, resolve } from "path";

type RawEnv = Record<string, string | undefined>;

function requireEnv(env: RawEnv, key: string) {
  const value = env[key]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

function parseNumber(value: string, key: string) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`Environment variable ${key} must be a number.`);
  return parsed;
}

function parseOrigins(value: string) {
  return value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export const appConfig = registerAs("app", () => {
  const env = process.env;
  const port = parseNumber(requireEnv(env, "PORT"), "PORT");
  const jwtExpiresInSeconds = parseNumber(requireEnv(env, "JWT_EXPIRES_IN_SECONDS"), "JWT_EXPIRES_IN_SECONDS");
  const frontendOrigins = parseOrigins(requireEnv(env, "FRONTEND_ORIGINS"));
  const jwtSecret = requireEnv(env, "JWT_SECRET");

  if (jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters long.");
  }

  if (!frontendOrigins.length) {
    throw new Error("FRONTEND_ORIGINS must include at least one origin.");
  }

  return {
    port,
    frontendOrigins,
    jwtSecret,
    jwtExpiresInSeconds,
    dataDir: resolve(process.cwd(), env.DATA_DIR || join(process.cwd(), "data")),
    defaultAdmin: {
      email: requireEnv(env, "ADMIN_EMAIL").toLowerCase(),
      password: requireEnv(env, "ADMIN_PASSWORD"),
      username: requireEnv(env, "ADMIN_USERNAME"),
      displayName: requireEnv(env, "ADMIN_DISPLAY_NAME"),
    },
  };
});
