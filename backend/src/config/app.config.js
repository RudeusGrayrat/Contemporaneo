"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.appConfig = void 0;
const config_1 = require("@nestjs/config");
const path_1 = require("path");
exports.appConfig = (0, config_1.registerAs)("app", () => ({
    port: Number(process.env.PORT || 4001),
    appUrl: process.env.APP_URL || "http://localhost:3000",
    jwtSecret: process.env.JWT_SECRET || "change-this-secret-before-production",
    jwtExpiresInSeconds: Number(process.env.JWT_EXPIRES_IN_SECONDS || 60 * 60 * 24 * 7),
    dataDir: process.env.DATA_DIR || (0, path_1.join)(process.cwd(), "data"),
    defaultAdmin: {
        email: process.env.ADMIN_EMAIL || "admin@contemporaneo.local",
        password: process.env.ADMIN_PASSWORD || "Admin12345!",
        username: process.env.ADMIN_USERNAME || "admin",
        displayName: process.env.ADMIN_DISPLAY_NAME || "Administrador Contemporaneo",
    },
}));
//# sourceMappingURL=app.config.js.map