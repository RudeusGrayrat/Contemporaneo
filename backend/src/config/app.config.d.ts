export declare const appConfig: (() => {
    port: number;
    appUrl: string;
    jwtSecret: string;
    jwtExpiresInSeconds: number;
    dataDir: string;
    defaultAdmin: {
        email: string;
        password: string;
        username: string;
        displayName: string;
    };
}) & import("@nestjs/config").ConfigFactoryKeyHost<{
    port: number;
    appUrl: string;
    jwtSecret: string;
    jwtExpiresInSeconds: number;
    dataDir: string;
    defaultAdmin: {
        email: string;
        password: string;
        username: string;
        displayName: string;
    };
}>;
