import { Request } from "express";
export declare enum PlatformRole {
    Guest = "guest",
    User = "user",
    Member = "member",
    Creator = "creator",
    Admin = "admin"
}
export declare enum SubscriptionTier {
    Free = "free",
    Plus = "plus",
    Pro = "pro"
}
export declare enum CreatorStatus {
    None = "none",
    Pending = "pending",
    Active = "active",
    Suspended = "suspended"
}
export declare enum Permission {
    ContentPreview = "content:preview",
    ContentPlayFree = "content:play_free",
    ContentDownloadFree = "content:download_free",
    ContentPlayPremium = "content:play_premium",
    ContentDownloadPremium = "content:download_premium",
    ContentPurchaseSingle = "content:purchase_single",
    CommentCreate = "comment:create",
    ProfileManageOwn = "profile:manage_own",
    CreatorApply = "creator:apply",
    CreatorUpload = "creator:upload",
    CreatorMonetize = "creator:monetize",
    AdminManageUsers = "admin:manage_users",
    AdminManageCreators = "admin:manage_creators",
    AdminManageSubscriptions = "admin:manage_subscriptions",
    AdminManageContent = "admin:manage_content",
    AdminGrantPermissions = "admin:grant_permissions",
    AdminViewMetrics = "admin:view_metrics"
}
export type SafeUser = {
    id: string;
    email: string;
    username: string;
    displayName: string;
    roles: PlatformRole[];
    subscriptionTier: SubscriptionTier;
    creatorStatus: CreatorStatus;
    permissions: Permission[];
    createdAt: string;
    updatedAt: string;
};
export type StoredUser = SafeUser & {
    passwordHash: string;
};
export type AuthenticatedRequest = Request & {
    user?: SafeUser;
};
