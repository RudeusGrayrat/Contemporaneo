import { Controller, Get, Param, Query, Req, Res, StreamableFile } from "@nestjs/common";
import { Request, Response } from "express";
import { PlaybackService } from "./playback.service";

@Controller("playback")
export class PlaybackController {
  constructor(private readonly playbackService: PlaybackService) {}

  @Get("works/:slug/manifest")
  getManifest(
    @Param("slug") slug: string,
    @Query("edition") editionId: string | undefined,
    @Req() request: Request,
  ) {
    return this.playbackService.getManifest(slug, request, editionId);
  }

  @Get("assets/:assetId")
  async getAsset(
    @Param("assetId") assetId: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const asset = await this.playbackService.getAuthorizedAsset(assetId, request);
    const safeFileName = asset.originalName.replace(/[^a-zA-Z0-9._-]/g, "-");

    response.set({
      "Content-Type": asset.mimeType,
      "Content-Length": String(asset.actualSize),
      "Content-Disposition": 'inline; filename="' + safeFileName + '"',
      "Cache-Control": asset.access === "free" ? "public, max-age=300" : "private, no-store",
      "ETag": '"' + asset.checksum + '"',
      "X-Content-Type-Options": "nosniff",
    });

    return new StreamableFile(asset.stream);
  }
}
