import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac, timingSafeEqual } from "crypto";

export type JwtPayload = {
  sub: string;
  email: string;
  username: string;
  roles: string[];
  exp?: number;
  iat?: number;
};

@Injectable()
export class JwtService {
  constructor(private readonly configService: ConfigService) {}

  sign(payload: Omit<JwtPayload, "iat" | "exp">) {
    const now = Math.floor(Date.now() / 1000);
    const expiresInSeconds = this.configService.get<number>("app.jwtExpiresInSeconds") ?? 604800;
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

  verify(token: string): JwtPayload {
    const [encodedHeader, encodedPayload, signature] = token.split(".");
    if (!encodedHeader || !encodedPayload || !signature) throw new UnauthorizedException("Invalid token.");

    const unsigned = `${encodedHeader}.${encodedPayload}`;
    const expectedSignature = this.signPart(unsigned);
    const received = Buffer.from(signature);
    const expected = Buffer.from(expectedSignature);
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
      throw new UnauthorizedException("Invalid token signature.");
    }

    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as JwtPayload;
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException("Expired token.");
    }

    return payload;
  }

  private base64UrlJson(value: unknown) {
    return Buffer.from(JSON.stringify(value)).toString("base64url");
  }

  private signPart(unsigned: string) {
    const secret = this.configService.get<string>("app.jwtSecret") ?? "change-this-secret-before-production";
    return createHmac("sha256", secret).update(unsigned).digest("base64url");
  }
}
