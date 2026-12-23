import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileFieldsInterceptor } from "@nestjs/platform-express";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { Permission, SafeUser } from "../../common/types/auth.types";
import { CatalogService } from "./catalog.service";
import { CreateEditionDto } from "./dto/create-edition.dto";
import { CreateWorkDto } from "./dto/create-work.dto";

@Controller("creator/catalog")
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions(Permission.CreatorUpload)
export class CreatorCatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get("works")
  list(@CurrentUser() user: SafeUser) {
    return this.catalogService.listWorkspace(user);
  }

  @Get("works/:workId")
  detail(@CurrentUser() user: SafeUser, @Param("workId") workId: string) {
    return this.catalogService.getWorkspace(user, workId);
  }

  @Post("works")
  create(@CurrentUser() user: SafeUser, @Body() input: CreateWorkDto) {
    return this.catalogService.createWork(user, input);
  }

  @Post("works/:workId/editions")
  createEdition(
    @CurrentUser() user: SafeUser,
    @Param("workId") workId: string,
    @Body() input: CreateEditionDto,
  ) {
    return this.catalogService.createEdition(user, workId, input);
  }

  @Post("editions/:editionId/versions")
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: "score", maxCount: 1 },
      { name: "midi", maxCount: 1 },
      { name: "pdf", maxCount: 1 },
      { name: "audio", maxCount: 1 },
    ]),
  )
  uploadVersion(
    @CurrentUser() user: SafeUser,
    @Param("editionId") editionId: string,
    @UploadedFiles()
    files: Partial<Record<"score" | "midi" | "pdf" | "audio", Express.Multer.File[]>>,
  ) {
    return this.catalogService.uploadVersion(user, editionId, files);
  }

  @Post("works/:workId/submit")
  submit(@CurrentUser() user: SafeUser, @Param("workId") workId: string) {
    return this.catalogService.submitForReview(user, workId);
  }

  @Post("works/:workId/reopen")
  reopen(@CurrentUser() user: SafeUser, @Param("workId") workId: string) {
    return this.catalogService.reopenDraft(user, workId);
  }
}