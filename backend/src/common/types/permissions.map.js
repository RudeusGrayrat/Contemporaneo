"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rolePermissions = void 0;
exports.resolvePermissions = resolvePermissions;
const auth_types_1 = require("./auth.types");
exports.rolePermissions = {
    [auth_types_1.PlatformRole.Guest]: [
        auth_types_1.Permission.ContentPreview,
        auth_types_1.Permission.ContentPlayFree,
        auth_types_1.Permission.ContentDownloadFree,
    ],
    [auth_types_1.PlatformRole.User]: [
        auth_types_1.Permission.ContentPreview,
        auth_types_1.Permission.ContentPlayFree,
        auth_types_1.Permission.ContentDownloadFree,
        auth_types_1.Permission.CommentCreate,
        auth_types_1.Permission.ProfileManageOwn,
        auth_types_1.Permission.CreatorApply,
    ],
    [auth_types_1.PlatformRole.Member]: [
        auth_types_1.Permission.ContentPreview,
        auth_types_1.Permission.ContentPlayFree,
        auth_types_1.Permission.ContentDownloadFree,
        auth_types_1.Permission.ContentPlayPremium,
        auth_types_1.Permission.ContentDownloadPremium,
        auth_types_1.Permission.ContentPurchaseSingle,
        auth_types_1.Permission.CommentCreate,
        auth_types_1.Permission.ProfileManageOwn,
        auth_types_1.Permission.CreatorApply,
    ],
    [auth_types_1.PlatformRole.Creator]: [
        auth_types_1.Permission.CreatorUpload,
        auth_types_1.Permission.CreatorMonetize,
    ],
    [auth_types_1.PlatformRole.Admin]: Object.values(auth_types_1.Permission),
};
function resolvePermissions(roles) {
    return Array.from(new Set(roles.flatMap((role) => exports.rolePermissions[role] ?? [])));
}
//# sourceMappingURL=permissions.map.js.map