import { Body, Controller, Get, Param, Patch, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { PlatformRole, SafeUser } from "../../common/types/auth.types";
import { CatalogService } from "./catalog.service";
import { BlockWorkDto } from "./dto/review-action.dto";

@Controller("admin/catalog")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(PlatformRole.Admin)
export class AdminCatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get("review")
  reviewQueue(@CurrentUser() user: SafeUser) {
    return this.catalogService.reviewQueue(user);
  }

  @Patch("works/:workId/publish")
  publish(@CurrentUser() user: SafeUser, @Param("workId") workId: string) {
    return this.catalogService.publish(user, workId);
  }

  @Patch("works/:workId/block")
  block(
    @CurrentUser() user: SafeUser,
    @Param("workId") workId: string,
    @Body() input: BlockWorkDto,
  ) {
    return this.catalogService.block(user, workId, input.reason);
  }
}
