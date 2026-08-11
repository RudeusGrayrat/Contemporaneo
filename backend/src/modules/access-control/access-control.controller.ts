import { Controller, Get } from "@nestjs/common";
import { PlatformRole, SubscriptionTier, CreatorStatus } from "../../common/types/auth.types";
import { rolePermissions } from "../../common/types/permissions.map";

@Controller("access-control")
export class AccessControlController {
  @Get("matrix")
  matrix() {
    return {
      philosophy: "Consumer access and creator mode are separate axes. Creator can earn money without automatically becoming a paying member.",
      roles: Object.values(PlatformRole),
      subscriptionTiers: Object.values(SubscriptionTier),
      creatorStatuses: Object.values(CreatorStatus),
      permissionsByRole: rolePermissions,
    };
  }
}
