import { registerAs } from "@nestjs/config";
import { join } from "path";

export const appConfig = registerAs("app", () => ({
  port: Number(process.env.PORT || 4001),
  appUrl: process.env.APP_URL || "http://localhost:3000",
  jwtSecret: process.env.JWT_SECRET || "change-this-secret-before-production",
  jwtExpiresInSeconds: Number(process.env.JWT_EXPIRES_IN_SECONDS || 60 * 60 * 24 * 7),
  dataDir: process.env.DATA_DIR || join(process.cwd(), "data"),
  defaultAdmin: {
    email: process.env.ADMIN_EMAIL || "admin@contemporaneo.local",
    password: process.env.ADMIN_PASSWORD || "Admin12345!",
    username: process.env.ADMIN_USERNAME || "admin",
    displayName: process.env.ADMIN_DISPLAY_NAME || "Administrador Contemporaneo",
  },
}));
