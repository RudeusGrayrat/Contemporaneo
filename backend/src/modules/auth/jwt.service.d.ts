import { ConfigService } from "@nestjs/config";
export type JwtPayload = {
    sub: string;
    email: string;
    username: string;
    roles: string[];
    exp?: number;
    iat?: number;
};
export declare class JwtService {
    private readonly configService;
    constructor(configService: ConfigService);
    sign(payload: Omit<JwtPayload, "iat" | "exp">): {
        token: string;
        expiresInSeconds: number;
    };
    verify(token: string): JwtPayload;
    private base64UrlJson;
    private signPart;
}
