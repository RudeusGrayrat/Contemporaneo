"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JwtService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const crypto_1 = require("crypto");
let JwtService = class JwtService {
    configService;
    constructor(configService) {
        this.configService = configService;
    }
    sign(payload) {
        const now = Math.floor(Date.now() / 1000);
        const expiresInSeconds = this.configService.get("app.jwtExpiresInSeconds") ?? 604800;
        const body = { ...payload, iat: now, exp: now + expiresInSeconds };
        const encodedHeader = this.base64UrlJson({ alg: "HS256", typ: "JWT" });
        const encodedPayload = this.base64UrlJson(body);
        const unsigned = `${encodedHeader}.${encodedPayload}`;
        const signature = this.signPart(unsigned);
        return {
            token: `${unsigned}.${signature}`,
            expiresInSeconds,
        };
    }
    verify(token) {
        const [encodedHeader, encodedPayload, signature] = token.split(".");
        if (!encodedHeader || !encodedPayload || !signature)
            throw new common_1.UnauthorizedException("Invalid token.");
        const unsigned = `${encodedHeader}.${encodedPayload}`;
        const expectedSignature = this.signPart(unsigned);
        const received = Buffer.from(signature);
        const expected = Buffer.from(expectedSignature);
        if (received.length !== expected.length || !(0, crypto_1.timingSafeEqual)(received, expected)) {
            throw new common_1.UnauthorizedException("Invalid token signature.");
        }
        const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
        if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
            throw new common_1.UnauthorizedException("Expired token.");
        }
        return payload;
    }
    base64UrlJson(value) {
        return Buffer.from(JSON.stringify(value)).toString("base64url");
    }
    signPart(unsigned) {
        const secret = this.configService.get("app.jwtSecret") ?? "change-this-secret-before-production";
        return (0, crypto_1.createHmac)("sha256", secret).update(unsigned).digest("base64url");
    }
};
exports.JwtService = JwtService;
exports.JwtService = JwtService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], JwtService);
//# sourceMappingURL=jwt.service.js.map