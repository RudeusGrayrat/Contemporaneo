import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { IsOptional, IsString, MaxLength } from "class-validator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { Permission, SafeUser } from "../../common/types/auth.types";
import { UsersService } from "../users/users.service";

class ApplyCreatorDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  displayAlias?: string;
}

@Controller("creators")
export class CreatorsController {
  constructor(private readonly usersService: UsersService) {}

  @Get("program")
  program() {
    return {
      title: "Programa de creadores",
      description: "Un creador puede subir y monetizar contenido, pero eso no equivale a una membresia premium.",
      status: "active",
    };
  }

  @Post("apply")
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(Permission.CreatorApply)
  async apply(@CurrentUser() user: SafeUser, @Body() dto: ApplyCreatorDto) {
    const updated = await this.usersService.requestCreator(user.id, dto.displayAlias);
    return { user: updated };
  }

  @Get("studio")
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(Permission.CreatorUpload)
  studio() {
    return {
      ok: true,
      message: "Zona privada para subir obras, gestionar ventas y revisar contenido publicado.",
    };
  }
}
