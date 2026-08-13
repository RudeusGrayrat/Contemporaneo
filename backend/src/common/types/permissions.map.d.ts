import { Permission, PlatformRole } from "./auth.types";
export declare const rolePermissions: Record<PlatformRole, Permission[]>;
export declare function resolvePermissions(roles: PlatformRole[]): Permission[];
