import { Request } from "express";
import { JwtService } from "../auth/jwt.service";
import { UsersRepository } from "../users/users.repository";
import { Permission, PlatformRole } from "../../common/types/auth.types";
export declare class ContentController {
    private readonly jwtService;
    private readonly usersRepository;
    constructor(jwtService: JwtService, usersRepository: UsersRepository);
    freeContent(): {
        items: {
            id: string;
            slug: string;
            title: string;
            access: string;
            canPlay: boolean;
            canDownload: boolean;
        }[];
    };
    getWork(slug: string, request: Request): {
        work: null;
        viewer: {
            status: string;
            displayName: string;
            roles: PlatformRole[];
            subscriptionTier: string;
            creatorStatus: string;
            permissions: Permission[];
        };
        resources: never[];
        simulatedActions?: undefined;
    } | {
        work: {
            id: string;
            slug: string;
            title: string;
            composer: string;
            arranger: string;
            instrument: string;
            level: string;
            tempo: number;
            key: string;
            timeSignature: string;
            summary: string;
            tablatureLines: string[];
        };
        viewer: {
            status: string;
            displayName: string;
            roles: PlatformRole[];
            subscriptionTier: string;
            creatorStatus: string;
            permissions: Permission[];
        };
        resources: {
            allowed: boolean;
            actionLabel: string;
            lockedReason: string | null;
            mockUrl: string | null;
            id: string;
            title: string;
            kind: "preview" | "playback" | "download" | "workspace";
            access: "free" | "registered" | "premium" | "creator" | "admin";
            requiredPermission: Permission;
            description: string;
        }[];
        simulatedActions: {
            play: string;
            download: string;
            workspace: string;
        };
    };
    private resolveUserFromRequest;
    private resolveViewer;
    private resolveResource;
    private getActionLabel;
    private getLockedReason;
}
