import { BadRequestException, Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from "@nestjs/common";
import { IsInt, IsNumber, IsString, Max, MaxLength, Min, MinLength } from "class-validator";
import { Request } from "express";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { SafeUser } from "../../common/types/auth.types";
import { PrismaService } from "../../database/prisma.service";
import { PlaybackService } from "./playback.service";

class ProgressDto {
  @IsInt() @Min(0) @Max(2147483647) positionMs!: number;
  @IsInt() @Min(0) @Max(2147483647) tickPosition!: number;
  @IsNumber() @Min(0.25) @Max(2) playbackSpeed!: number;
}
class AnnotationDto {
  @IsInt() @Min(1) @Max(100000) measure!: number;
  @IsString() @MinLength(1) @MaxLength(2000) body!: string;
}

@Controller("study/:slug/:editionId")
@UseGuards(JwtAuthGuard)
export class StudyController {
  constructor(private readonly prisma: PrismaService, private readonly playback: PlaybackService) {}

  private async authorize(slug: string, editionId: string, req: Request) {
    const manifest = await this.playback.getManifest(slug, req, editionId);
    return manifest.edition.id;
  }

  @Get()
  async get(@CurrentUser() user: SafeUser, @Param("slug") slug: string, @Param("editionId") editionId: string, @Req() req: Request) {
    const id = await this.authorize(slug, editionId, req);
    const [progress, annotations] = await Promise.all([
      this.prisma.playbackProgress.findUnique({ where: { userId_editionId: { userId: user.id, editionId: id } } }),
      this.prisma.annotation.findMany({ where: { userId: user.id, editionId: id }, orderBy: [{ measureIndex: "asc" }, { createdAt: "asc" }] }),
    ]);
    return { progress, annotations };
  }

  @Put("progress")
  async save(@CurrentUser() user: SafeUser, @Param("slug") slug: string, @Param("editionId") editionId: string, @Req() req: Request, @Body() input: ProgressDto) {
    const id = await this.authorize(slug, editionId, req);
    const progress = await this.prisma.playbackProgress.upsert({ where: { userId_editionId: { userId: user.id, editionId: id } }, create: { userId: user.id, editionId: id, ...input }, update: input });
    return { progress };
  }

  @Post("annotations")
  async add(@CurrentUser() user: SafeUser, @Param("slug") slug: string, @Param("editionId") editionId: string, @Req() req: Request, @Body() input: AnnotationDto) {
    const id = await this.authorize(slug, editionId, req);
    const body = input.body.trim();
    if (!body) throw new BadRequestException("La anotacion no puede estar vacia.");
    return { annotation: await this.prisma.annotation.create({ data: { userId: user.id, editionId: id, measureIndex: input.measure - 1, body } }) };
  }

  @Delete("annotations/:id")
  async remove(@CurrentUser() user: SafeUser, @Param("slug") slug: string, @Param("editionId") editionId: string, @Param("id") annotationId: string, @Req() req: Request) {
    const id = await this.authorize(slug, editionId, req);
    await this.prisma.annotation.deleteMany({ where: { id: annotationId, userId: user.id, editionId: id } });
    return { ok: true };
  }
}
