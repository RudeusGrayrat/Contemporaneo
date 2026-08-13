"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Permission = exports.CreatorStatus = exports.SubscriptionTier = exports.PlatformRole = void 0;
var PlatformRole;
(function (PlatformRole) {
    PlatformRole["Guest"] = "guest";
    PlatformRole["User"] = "user";
    PlatformRole["Member"] = "member";
    PlatformRole["Creator"] = "creator";
    PlatformRole["Admin"] = "admin";
})(PlatformRole || (exports.PlatformRole = PlatformRole = {}));
var SubscriptionTier;
(function (SubscriptionTier) {
    SubscriptionTier["Free"] = "free";
    SubscriptionTier["Plus"] = "plus";
    SubscriptionTier["Pro"] = "pro";
})(SubscriptionTier || (exports.SubscriptionTier = SubscriptionTier = {}));
var CreatorStatus;
(function (CreatorStatus) {
    CreatorStatus["None"] = "none";
    CreatorStatus["Pending"] = "pending";
    CreatorStatus["Active"] = "active";
    CreatorStatus["Suspended"] = "suspended";
})(CreatorStatus || (exports.CreatorStatus = CreatorStatus = {}));
var Permission;
(function (Permission) {
    Permission["ContentPreview"] = "content:preview";
    Permission["ContentPlayFree"] = "content:play_free";
    Permission["ContentDownloadFree"] = "content:download_free";
    Permission["ContentPlayPremium"] = "content:play_premium";
    Permission["ContentDownloadPremium"] = "content:download_premium";
    Permission["ContentPurchaseSingle"] = "content:purchase_single";
    Permission["CommentCreate"] = "comment:create";
    Permission["ProfileManageOwn"] = "profile:manage_own";
    Permission["CreatorApply"] = "creator:apply";
    Permission["CreatorUpload"] = "creator:upload";
    Permission["CreatorMonetize"] = "creator:monetize";
    Permission["AdminManageUsers"] = "admin:manage_users";
    Permission["AdminManageCreators"] = "admin:manage_creators";
    Permission["AdminManageSubscriptions"] = "admin:manage_subscriptions";
    Permission["AdminManageContent"] = "admin:manage_content";
    Permission["AdminGrantPermissions"] = "admin:grant_permissions";
    Permission["AdminViewMetrics"] = "admin:view_metrics";
})(Permission || (exports.Permission = Permission = {}));
//# sourceMappingURL=auth.types.js.map