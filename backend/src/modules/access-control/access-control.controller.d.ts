import { PlatformRole, SubscriptionTier, CreatorStatus } from "../../common/types/auth.types";
export declare class AccessControlController {
    matrix(): {
        philosophy: string;
        roles: PlatformRole[];
        subscriptionTiers: SubscriptionTier[];
        creatorStatuses: CreatorStatus[];
        permissionsByRole: Record<PlatformRole, import("../../common/types/auth.types").Permission[]>;
    };
}
