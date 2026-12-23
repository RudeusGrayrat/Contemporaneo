import { Body, Controller, Get, NotFoundException, Param, Patch, Req, UseGuards } from "@nestjs/common";
import { IsIn, IsObject, IsOptional, IsString, MaxLength } from "class-validator";
import { Request } from "express";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ExperienceLevel, SafeUser } from "../../common/types/auth.types";
import { PrismaService } from "../../database/prisma.service";
import { JwtService } from "../auth/jwt.service";
import { UsersService } from "./users.service";

class UpdateProfileDto {
  @IsOptional() @IsString() @MaxLength(100) headline?: string;
  @IsOptional() @IsString() @MaxLength(2000) bio?: string;
  @IsOptional() @IsString() @MaxLength(100) location?: string;
  @IsOptional() @IsString() @MaxLength(240) websiteUrl?: string;
  @IsOptional() @IsObject() socialLinks?: Record<string, string>;
  @IsOptional() @IsIn(["beginner", "student", "professional"]) experienceLevel?: ExperienceLevel;
}

@Controller("profile")
export class ProfileController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async get(@CurrentUser() user: SafeUser) {
    return { profile: await this.prisma.profile.findUnique({ where: { userId: user.id } }) };
  }

  @Patch()
  @UseGuards(JwtAuthGuard)
  async update(@CurrentUser() user: SafeUser, @Body() input: UpdateProfileDto) {
    const textFields: Record<string, string> = {};
    for (const key of ["headline", "bio", "location", "websiteUrl"] as const) {
      if (typeof input[key] === "string") {
        textFields[key] = input[key]!.trim();
      }
    }
    const cleanLinks = input.socialLinks && typeof input.socialLinks === "object"
      ? Object.fromEntries(
          Object.entries(input.socialLinks)
            .filter(([k, v]) => ["youtube", "instagram", "spotify", "soundcloud"].includes(k) && typeof v === "string")
            .map(([k, v]) => [k, v.trim().slice(0, 240)])
            .filter(([, v]) => Boolean(v)),
        )
      : undefined;

    const data = {
      ...textFields,
      ...(cleanLinks !== undefined ? { socialLinks: cleanLinks } : {}),
    };
    if (input.experienceLevel) {
      await this.usersService.updateExperienceLevel(user.id, input.experienceLevel);
    }
    const profile = await this.prisma.profile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...data },
      update: data,
    });
    return { profile, experienceLevel: input.experienceLevel ?? user.experienceLevel };
  }

  @Get("public/:username")
  async publicProfile(@Param("username") username: string, @Req() request: Request) {
    const viewerId = await this.resolveViewerId(request);
    const normalized = username.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { username: normalized },
      include: {
        roles: true,
        profile: true,
        works: {
          where: { status: "published", visibility: "public" },
          orderBy: { publishedAt: "desc" },
          select: {
            id: true,
            slug: true,
            title: true,
            summary: true,
            composer: true,
            instrument: true,
            level: true,
            accessTier: true,
            priceCents: true,
            youtubeUrl: true,
            publishedAt: true,
          },
        },
        _count: {
          select: {
            favorites: true,
            followers: true,
            comments: { where: { status: "visible" } },
          },
        },
      },
    });
    if (!user) throw new NotFoundException("Perfil no encontrado.");

    const isFollowing = viewerId && viewerId !== user.id
      ? Boolean(
          await this.prisma.creatorFollow.findUnique({
            where: { followerId_creatorId: { followerId: viewerId, creatorId: user.id } },
            select: { id: true },
          }),
        )
      : false;

    return {
      profile: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        roles: user.roles.map((r) => r.role),
        creatorStatus: user.creatorStatus,
        experienceLevel: user.experienceLevel,
        joinedAt: user.createdAt,
        headline: user.profile?.headline ?? null,
        bio: user.profile?.bio ?? null,
        location: user.profile?.location ?? null,
        websiteUrl: user.profile?.websiteUrl ?? null,
        socialLinks: user.profile?.socialLinks ?? {},
        works: user.works,
        isFollowing,
        isOwnProfile: viewerId === user.id,
        stats: {
          publishedWorks: user.works.length,
          followersCount: user._count.followers,
          favoritesCount: user._count.favorites,
          commentsCount: user._count.comments,
        },
      },
    };
  }

  private async resolveViewerId(request: Request): Promise<string | null> {
    const [scheme, token] = String(request.headers.authorization ?? "").split(" ");
    if (scheme !== "Bearer" || !token) return null;
    try {
      const payload = this.jwtService.verify(token);
      return (await this.prisma.user.findFirst({ where: { id: payload.sub, sessionVersion: payload.version ?? 0 }, select: { id: true } }))?.id ?? null;
    } catch {
      return null;
    }
  }
}
