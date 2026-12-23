import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import { IsString, MaxLength, MinLength } from "class-validator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { Permission, PlatformRole, SafeUser } from "../../common/types/auth.types";
import { PrismaService } from "../../database/prisma.service";

class CreateCommentDto {
  @IsString()
  @MinLength(2)
  @MaxLength(1500)
  body!: string;
}

@Controller()
export class CommunityCommentsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("catalog/works/:slug/comments")
  async listWorkComments(@Param("slug") slug: string) {
    const work = await this.prisma.work.findFirst({
      where: { slug, status: "published", visibility: "public" },
      select: { id: true },
    });
    if (!work) throw new NotFoundException("Obra no disponible.");

    const comments = await this.prisma.comment.findMany({
      where: { workId: work.id, status: "visible" },
      orderBy: { createdAt: "desc" },
      take: 60,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            roles: { select: { role: true } },
            profile: { select: { headline: true } },
          },
        },
      },
    });

    return {
      comments: comments.map((comment) => ({
        id: comment.id,
        body: comment.body,
        createdAt: comment.createdAt,
        author: {
          id: comment.user.id,
          username: comment.user.username,
          displayName: comment.user.displayName,
          headline: comment.user.profile?.headline ?? null,
          roles: comment.user.roles.map((r) => r.role),
        },
      })),
    };
  }

  @Post("catalog/works/:slug/comments")
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(Permission.CommentCreate)
  async addWorkComment(
    @CurrentUser() user: SafeUser,
    @Param("slug") slug: string,
    @Body() dto: CreateCommentDto,
  ) {
    const cleanBody = dto.body.trim();
    if (cleanBody.length < 2) {
      throw new BadRequestException("Escribe un comentario con contenido.");
    }

    const work = await this.prisma.work.findFirst({
      where: { slug, status: "published", visibility: "public" },
      select: { id: true, title: true, ownerId: true },
    });
    if (!work) throw new NotFoundException("Obra no disponible.");

    const comment = await this.prisma.comment.create({
      data: {
        workId: work.id,
        userId: user.id,
        body: cleanBody,
        status: "visible",
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            roles: { select: { role: true } },
            profile: { select: { headline: true } },
          },
        },
      },
    });

    if (work.ownerId !== user.id) {
      await this.prisma.notification.create({
        data: {
          userId: work.ownerId,
          type: "comment.created",
          title: `Nuevo comentario en "${work.title}"`,
          body: `${user.displayName} comentó: "${cleanBody.slice(0, 140)}"`,
        },
      });
    }

    return {
      comment: {
        id: comment.id,
        body: comment.body,
        createdAt: comment.createdAt,
        author: {
          id: comment.user.id,
          username: comment.user.username,
          displayName: comment.user.displayName,
          headline: comment.user.profile?.headline ?? null,
          roles: comment.user.roles.map((r) => r.role),
        },
      },
    };
  }

  @Delete("catalog/comments/:commentId")
  @UseGuards(JwtAuthGuard)
  async removeComment(@CurrentUser() user: SafeUser, @Param("commentId") commentId: string) {
    const comment = await this.prisma.comment.findUnique({
      where: { id: commentId },
      select: { id: true, userId: true },
    });
    if (!comment) throw new NotFoundException("Comentario no encontrado.");

    const isAdmin = user.roles.includes(PlatformRole.Admin);
    if (comment.userId !== user.id && !isAdmin) {
      throw new ForbiddenException("No puedes eliminar este comentario.");
    }

    await this.prisma.comment.update({
      where: { id: commentId },
      data: { status: "hidden" },
    });
    return { ok: true };
  }

  @Get("community/overview")
  async communityOverview() {
    const [worksCount, composersCount, creators, recentComments, featuredWorks] = await Promise.all([
      this.prisma.work.count({ where: { status: "published", visibility: "public" } }),
      this.prisma.composer.count(),
      this.prisma.user.findMany({
        where: {
          OR: [
            { works: { some: { status: "published", visibility: "public" } } },
            { profile: { bio: { not: null } } },
          ],
        },
        take: 8,
        orderBy: { createdAt: "asc" },
        select: {
          username: true,
          displayName: true,
          creatorStatus: true,
          roles: { select: { role: true } },
          profile: { select: { headline: true, location: true, bio: true } },
          _count: {
            select: {
              works: { where: { status: "published", visibility: "public" } },
            },
          },
        },
      }),
      this.prisma.comment.findMany({
        where: { status: "visible", work: { status: "published", visibility: "public" } },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: {
          user: { select: { username: true, displayName: true } },
          work: { select: { slug: true, title: true, composer: true } },
        },
      }),
      this.prisma.work.findMany({
        where: { status: "published", visibility: "public" },
        orderBy: [{ favorites: { _count: "desc" } }, { publishedAt: "desc" }],
        take: 4,
        select: {
          id: true,
          slug: true,
          title: true,
          composer: true,
          instrument: true,
          level: true,
          _count: { select: { favorites: true, comments: { where: { status: "visible" } } } },
        },
      }),
    ]);

    return {
      stats: {
        publishedWorks: worksCount,
        composers: composersCount,
        activeProfiles: creators.length,
        visibleComments: recentComments.length,
      },
      profiles: creators.map((item) => ({
        username: item.username,
        displayName: item.displayName,
        roles: item.roles.map((r) => r.role),
        headline: item.profile?.headline ?? null,
        location: item.profile?.location ?? null,
        bio: item.profile?.bio ?? null,
        publishedWorks: item._count.works,
      })),
      recentComments: recentComments.map((item) => ({
        id: item.id,
        body: item.body,
        createdAt: item.createdAt,
        author: item.user,
        work: item.work,
      })),
      featuredWorks,
    };
  }
}
