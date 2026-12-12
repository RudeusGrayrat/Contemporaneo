import { Body, Controller, Delete, Get, NotFoundException, Post, UseGuards } from "@nestjs/common";
import { IsString, MaxLength, MinLength } from "class-validator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { SafeUser } from "../../common/types/auth.types";
import { PrismaService } from "../../database/prisma.service";

class FavoriteDto {
  @IsString() @MinLength(1) @MaxLength(100) workId!: string;
}

@Controller("favorites")
@UseGuards(JwtAuthGuard)
export class FavoritesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@CurrentUser() user: SafeUser) {
    const favorites = await this.prisma.favorite.findMany({
      where: { userId: user.id, work: { status: "published", visibility: "public" } },
      orderBy: { createdAt: "desc" },
      select: { work: { select: { id: true, slug: true, title: true, composer: true } } },
    });
    return { works: favorites.map(({ work }) => work) };
  }

  @Post()
  async add(@CurrentUser() user: SafeUser, @Body() input: FavoriteDto) {
    const work = await this.prisma.work.findFirst({ where: { id: input.workId, status: "published", visibility: "public" }, select: { id: true } });
    if (!work) throw new NotFoundException("Obra no disponible.");
    await this.prisma.favorite.upsert({ where: { userId_workId: { userId: user.id, workId: work.id } }, create: { userId: user.id, workId: work.id }, update: {} });
    return { ok: true };
  }

  @Delete()
  async remove(@CurrentUser() user: SafeUser, @Body() input: FavoriteDto) {
    await this.prisma.favorite.deleteMany({ where: { userId: user.id, workId: input.workId } });
    return { ok: true };
  }
}
