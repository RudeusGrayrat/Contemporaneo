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
  const assetSigningSecret = requireEnv(env, "ASSET_SIGNING_SECRET");
  const storageDriver = (env.STORAGE_DRIVER || "local").trim();
  const uploadMaxFileBytes = parseNumber(env.UPLOAD_MAX_FILE_BYTES || "26214400", "UPLOAD_MAX_FILE_BYTES");
  const creatorStorageQuotaBytes = parseNumber(
    env.CREATOR_STORAGE_QUOTA_BYTES || "536870912",
    "CREATOR_STORAGE_QUOTA_BYTES",
  );
  const signedUrlTtlSeconds = parseNumber(env.SIGNED_URL_TTL_SECONDS || "300", "SIGNED_URL_TTL_SECONDS");
  const previewMeasureCount = parseNumber(env.PREVIEW_MEASURE_COUNT || "2", "PREVIEW_MEASURE_COUNT");

  if (storageDriver !== "local") {
    throw new Error("STORAGE_DRIVER currently supports local. S3 will use the same storage port.");
  }

  if (assetSigningSecret.length < 32) {
    throw new Error("ASSET_SIGNING_SECRET must be at least 32 characters long.");
  }

  if (uploadMaxFileBytes <= 0 || creatorStorageQuotaBytes < uploadMaxFileBytes) {
    throw new Error("Storage quota must be positive and at least one maximum-sized file.");
  }

  if (signedUrlTtlSeconds < 30 || signedUrlTtlSeconds > 3600) {
    throw new Error("SIGNED_URL_TTL_SECONDS must be between 30 and 3600.");
  }

  if (previewMeasureCount < 1 || previewMeasureCount > 16) {
    throw new Error("PREVIEW_MEASURE_COUNT must be between 1 and 16.");
  }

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
    playbackAssetRoot: resolve(process.cwd(), env.PLAYBACK_ASSET_ROOT || "assets"),
    storage: {
      driver: storageDriver,
      privateRoot: resolve(process.cwd(), env.PRIVATE_STORAGE_ROOT || "storage/private"),
      uploadMaxFileBytes,
      creatorStorageQuotaBytes,
      signedUrlTtlSeconds,
      previewMeasureCount,
      assetSigningSecret,
      publicApiUrl: (env.PUBLIC_API_URL || `http://localhost:${port}/api`).replace(/\/$/, ""),
    },
    defaultAdmin: {
      email: requireEnv(env, "ADMIN_EMAIL").toLowerCase(),
      password: requireEnv(env, "ADMIN_PASSWORD"),
      username: requireEnv(env, "ADMIN_USERNAME"),
      displayName: requireEnv(env, "ADMIN_DISPLAY_NAME"),
    },
  };
});
