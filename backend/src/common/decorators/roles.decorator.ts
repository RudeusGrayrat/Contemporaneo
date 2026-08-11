import { SetMetadata } from "@nestjs/common";
import { PlatformRole } from "../types/auth.types";

export const ROLES_KEY = "roles";
export const Roles = (...roles: PlatformRole[]) => SetMetadata(ROLES_KEY, roles);
