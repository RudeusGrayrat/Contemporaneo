import { Permission, PlatformRole } from "./auth.types";

export const rolePermissions: Record<PlatformRole, Permission[]> = {
  [PlatformRole.Guest]: [
    Permission.ContentPreview,
    Permission.ContentPlayFree,
    Permission.ContentDownloadFree,
  ],
  [PlatformRole.User]: [
    Permission.ContentPreview,
    Permission.ContentPlayFree,
    Permission.ContentDownloadFree,
    Permission.CommentCreate,
    Permission.ProfileManageOwn,
    Permission.CreatorApply,
  ],
  [PlatformRole.Member]: [
    Permission.ContentPreview,
    Permission.ContentPlayFree,
    Permission.ContentDownloadFree,
    Permission.ContentPlayPremium,
    Permission.ContentDownloadPremium,
    Permission.ContentPurchaseSingle,
    Permission.CommentCreate,
    Permission.ProfileManageOwn,
    Permission.CreatorApply,
  ],
  [PlatformRole.Creator]: [
    Permission.CreatorUpload,
    Permission.CreatorMonetize,
  ],
  [PlatformRole.Admin]: Object.values(Permission).filter(p=>p!==Permission.AdminManageSubscriptions&&p!==Permission.AdminGrantPermissions),
};

export function resolvePermissions(roles: PlatformRole[]) {
  return Array.from(new Set(roles.flatMap((role) => rolePermissions[role] ?? [])));
}
