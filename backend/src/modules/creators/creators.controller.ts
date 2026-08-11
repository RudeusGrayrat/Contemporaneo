import { Controller, Get, UseGuards } from "@nestjs/common";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { Permission } from "../../common/types/auth.types";

@Controller("creators")
export class CreatorsController {
  @Get("program")
  program() {
    return {
      title: "Programa de creadores",
      description: "Un creador puede subir y monetizar contenido, pero eso no equivale a una membresia premium.",
      status: "planned",
    };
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
