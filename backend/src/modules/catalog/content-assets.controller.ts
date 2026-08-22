import {
  Controller,
  Get,
  Param,
  Query,
  Res,
  UseGuards,
} from "@nestjs/common";
import { Response } from "express";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { SafeUser } from "../../common/types/auth.types";
import { CatalogService } from "./catalog.service";
import { AssetAccessQueryDto, SignedAssetQueryDto } from "./dto/asset-access.dto";

@Controller("content-assets")
export class ContentAssetsController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get(":assetId/access-url")
  @UseGuards(JwtAuthGuard)
  accessUrl(
    @CurrentUser() user: SafeUser,
    @Param("assetId") assetId: string,
    @Query() query: AssetAccessQueryDto,
  ) {
    return this.catalogService.createAssetUrl(user, assetId, query.disposition);
  }

  @Get(":assetId/file")
  async file(
    @Param("assetId") assetId: string,
    @Query() query: SignedAssetQueryDto,
    @Res() response: Response,
  ) {
    const { asset, object, disposition } = await this.catalogService.openSignedAsset(
      assetId,
      query.expires,
      query.disposition,
      query.signature,
    );
    const fallbackName = asset.originalName.replace(/[^a-zA-Z0-9._ -]/g, "_");
    const encodedName = encodeURIComponent(asset.originalName);

    response.setHeader("Content-Type", asset.mimeType);
    response.setHeader("Content-Length", String(object.size));
    response.setHeader("ETag", '"' + asset.checksum + '"');
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Cache-Control", "private, max-age=300");
    response.setHeader(
      "Content-Disposition",
      disposition + '; filename="' + fallbackName + '"; filename*=UTF-8\'\'' + encodedName,
    );
    object.stream.pipe(response);
  }
}
