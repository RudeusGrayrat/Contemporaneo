import { Controller, Get, Param, Patch, UseGuards } from "@nestjs/common";
import { Roles } from "../../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { PlatformRole, SubscriptionTier } from "../../common/types/auth.types";
import { UsersService } from "../users/users.service";

@Controller("admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(PlatformRole.Admin)
export class AdminController {
  constructor(private readonly usersService: UsersService) {}

  @Get("summary")
  async summary() {
    const users = await this.usersService.findAllSafe();
    return {
      metrics: {
        users: users.length,
        admins: users.filter((user) => user.roles.includes(PlatformRole.Admin)).length,
        members: users.filter((user) => user.roles.includes(PlatformRole.Member)).length,
        creators: users.filter((user) => user.roles.includes(PlatformRole.Creator)).length,
      },
      recentUsers: users.slice(-10).reverse(),
    };
  }

  @Get("users")
  async users() {
    return { users: await this.usersService.findAllSafe() };
  }

  @Patch("users/:id/member")
  async grantMember(@Param("id") id: string) {
    const user = await this.usersService.grantMember(id, SubscriptionTier.Plus);
    return { user };
  }

  @Patch("users/:id/creator")
  async activateCreator(@Param("id") id: string) {
    const user = await this.usersService.activateCreator(id);
    return { user };
  }
}
