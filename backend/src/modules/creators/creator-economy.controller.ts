import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from "class-validator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { OwnerGuard } from "./owner.controller";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

import { PlatformRole, SafeUser } from "../../common/types/auth.types";
import { PrismaService } from "../../database/prisma.service";

class CreateCustomOrderDto {
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  songTitle!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  instrument!: string;

  @IsIn(["beginner", "intermediate", "advanced"])
  targetLevel!: string;

  @IsString()
  @MinLength(5)
  @MaxLength(1500)
  notes!: string;

  @Type(() => Number)
  @IsInt()
  @Min(500)
  @Max(100000)
  budgetCents!: number;
}

class UpdateOrderStatusDto {
  @IsIn(["accepted", "completed", "declined"])
  status!: "accepted" | "completed" | "declined";

  @IsOptional()
  @IsString()
  @MaxLength(120)
  deliveredWorkSlug?: string;
}

const MIN_PAYOUT_CENTS = 2500; // $25.00 USD umbral minimo para no perder en comisiones de retiro
const PLATFORM_POOL_RETENTION_BPS = 5000; // 50% plataforma / 50% Creator Pool en suscripciones

@Controller("economy")
@UseGuards(JwtAuthGuard)
export class CreatorEconomyController {
  constructor(private readonly prisma: PrismaService) {}

  @Post("creators/:username/follow")
  async followCreator(@CurrentUser() follower: SafeUser, @Param("username") username: string) {
    const creator = await this.prisma.user.findUnique({
      where: { username: username.trim().toLowerCase() },
      select: { id: true, displayName: true },
    });
    if (!creator) throw new NotFoundException("Creador no encontrado.");
    if (creator.id === follower.id) {
      throw new BadRequestException("No puedes seguir tu propio perfil.");
    }

    const existing = await this.prisma.creatorFollow.findUnique({
      where: { followerId_creatorId: { followerId: follower.id, creatorId: creator.id } },
    });
    if (!existing) {
      await this.prisma.$transaction([
        this.prisma.creatorFollow.create({
          data: { followerId: follower.id, creatorId: creator.id },
        }),
        this.prisma.notification.create({
          data: {
            userId: creator.id,
            type: "creator.followed",
            title: "Nuevo seguidor en tu canal",
            body: `${follower.displayName} (@${follower.username}) comenzó a seguir tu trabajo musical.`,
          },
        }),
      ]);
    }

    const followersCount = await this.prisma.creatorFollow.count({ where: { creatorId: creator.id } });
    return { ok: true, followersCount };
  }

  @Delete("creators/:username/follow")
  async unfollowCreator(@CurrentUser() follower: SafeUser, @Param("username") username: string) {
    const creator = await this.prisma.user.findUnique({
      where: { username: username.trim().toLowerCase() },
      select: { id: true },
    });
    if (!creator) throw new NotFoundException("Creador no encontrado.");

    await this.prisma.creatorFollow.deleteMany({
      where: { followerId: follower.id, creatorId: creator.id },
    });
    const followersCount = await this.prisma.creatorFollow.count({ where: { creatorId: creator.id } });
    return { ok: true, followersCount };
  }

  @Post("creators/:username/orders")
  async createCustomOrder(
    @CurrentUser() requester: SafeUser,
    @Param("username") username: string,
    @Body() dto: CreateCustomOrderDto,
  ) {
    const creator = await this.prisma.user.findUnique({
      where: { username: username.trim().toLowerCase() },
      select: { id: true, displayName: true, roles: { select: { role: true } } },
    });
    if (!creator) throw new NotFoundException("Creador no encontrado.");
    if (creator.id === requester.id) {
      throw new BadRequestException("No puedes enviarte un encargo a ti mismo.");
    }

    const platformFeeCents = Math.round(dto.budgetCents * 0.2); // 20% comision plataforma
    const creatorShareCents = dto.budgetCents - platformFeeCents; // 80% creador

    const order = await this.prisma.$transaction(async (tx) => {
      const created = await tx.customOrder.create({
        data: {
          requesterId: requester.id,
          creatorId: creator.id,
          songTitle: dto.songTitle.trim(),
          instrument: dto.instrument.trim(),
          targetLevel: dto.targetLevel,
          notes: dto.notes.trim(),
          budgetCents: dto.budgetCents,
          creatorShareCents,
          platformFeeCents,
          status: "pending",
        },
      });
      await tx.notification.create({
        data: {
          userId: creator.id,
          type: "economy.order_received",
          title: `Nuevo encargo a medida: "${dto.songTitle.trim()}"`,
          body: `${requester.displayName} ofreció $${(dto.budgetCents / 100).toFixed(2)} USD por un arreglo para ${dto.instrument.trim()}. Revísalo en Creator Studio.`,
        },
      });
      return created;
    });

    return { order };
  }

  @Patch("orders/:orderId/status")
  async updateOrderStatus(
    @CurrentUser() user: SafeUser,
    @Param("orderId") orderId: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    const order = await this.prisma.customOrder.findUnique({
      where: { id: orderId },
    });
    if (!order) throw new NotFoundException("Encargo no encontrado.");
    const isAdmin = user.roles.includes(PlatformRole.Admin);
    if (order.creatorId !== user.id && !isAdmin) {
      throw new ForbiddenException("No puedes gestionar este encargo.");
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const next = await tx.customOrder.update({
        where: { id: orderId },
        data: {
          status: dto.status,
          ...(dto.deliveredWorkSlug ? { deliveredWorkSlug: dto.deliveredWorkSlug.trim() } : {}),
        },
      });
      const statusText =
        dto.status === "accepted"
          ? "aceptó tu encargo y comenzó a trabajar en el arreglo"
          : dto.status === "completed"
            ? "completó y entregó tu encargo musical"
            : "no pudo tomar tu encargo en este momento";
      await tx.notification.create({
        data: {
          userId: order.requesterId,
          type: "economy.order_updated",
          title: `Actualización de encargo: "${order.songTitle}"`,
          body: `${user.displayName} ${statusText}.`,
        },
      });
      return next;
    });

    return { order: updated };
  }

  @Get("creator/summary")
  async creatorSummary(@CurrentUser() user: SafeUser) {
    const [
      followersCount,
      creatorAccount,
      sales,
      myEngagementDownloads,
      myEngagementSessions,
      totalPlatformDownloads,
      totalPlatformSessions,
      activePaidSubscriptions,
      receivedOrders,
    ] = await Promise.all([
      this.prisma.creatorFollow.count({ where: { creatorId: user.id } }),
      this.prisma.creatorAccount.findUnique({ where: { userId: user.id } }),
      this.prisma.workPurchase.findMany({
        where: { work: { ownerId: user.id }, status: "paid", provider: { notIn: ["sandbox","simulator","paypal-sandbox"] } },
        orderBy: { createdAt: "desc" },
        take: 25,
        include: {
          work: { select: { title: true, slug: true } },
          buyer: { select: { displayName: true, username: true } },
        },
      }),
      this.prisma.downloadEvent.count({ where: { work: { ownerId: user.id } } }),
      this.prisma.playbackProgress.count({ where: { edition: { work: { ownerId: user.id } } } }),
      this.prisma.downloadEvent.count(),
      this.prisma.playbackProgress.count(),
      this.prisma.subscription.findMany({
        where: { status: "active", provider: { in: ["paypal","stripe"] } },
        include: { plan: { select: { priceCents: true } } },
      }),
      this.prisma.customOrder.findMany({
        where: { creatorId: user.id },
        orderBy: { createdAt: "desc" },
        take: 20,
        include: {
          requester: { select: { displayName: true, username: true } },
        },
      }),
    ]);

    const directGrossCents = sales.reduce((sum, item) => sum + item.amountCents, 0);
    const directNetCents = sales.reduce((sum, item) => sum + item.creatorShareCents, 0);
    const completedOrdersNetCents = receivedOrders
      .filter((item) => item.status === "completed")
      .reduce((sum, item) => sum + item.creatorShareCents, 0);

    const monthlySubscriptionGrossCents = activePaidSubscriptions.reduce(
      (sum, sub) => sum + (sub.plan.priceCents ?? 0),
      0,
    );
    const creatorPoolTotalCents = Math.round(
      (monthlySubscriptionGrossCents * (10000 - PLATFORM_POOL_RETENTION_BPS)) / 10000,
    );
    const myUnits = myEngagementDownloads + myEngagementSessions;
    const totalUnits = Math.max(totalPlatformDownloads + totalPlatformSessions, 1);
    const poolShareRatio = (myEngagementDownloads + myEngagementSessions) > 0 ? myUnits / totalUnits : 0;
    const estimatedPoolShareCents = Math.round(creatorPoolTotalCents * poolShareRatio);

    const availableBalanceCents = directNetCents;

    return {
      followersCount,
      revenueShareBps: creatorAccount?.revenueShareBps ?? 7000,
      minPayoutCents: MIN_PAYOUT_CENTS,
      canRequestPayout: availableBalanceCents >= MIN_PAYOUT_CENTS,
      earnings: {
        directSalesCount: sales.length,
        directGrossCents,
        directNetCents,
        completedOrdersNetCents,
        estimatedPoolShareCents,
        poolSharePercent: Math.round(poolShareRatio * 1000) / 10,
        availableBalanceCents,
      },
      recentSales: sales.map((s) => ({
        id: s.id,
        workTitle: s.work.title,
        workSlug: s.work.slug,
        buyerName: s.buyer.displayName,
        amountCents: s.amountCents,
        creatorShareCents: s.creatorShareCents,
        createdAt: s.createdAt,
      })),
      orders: receivedOrders,
    };
  }

  @Get("admin/summary")
  @UseGuards(OwnerGuard)
  async adminEconomySummary() {
    const paid=await this.prisma.workPurchase.aggregate({
      where:{status:"paid",provider:{notIn:["sandbox","simulator","paypal-sandbox"]},currency:"USD"},
      _count:true,_sum:{amountCents:true,platformFeeCents:true,creatorShareCents:true}
    });
    return {
      salesCount:paid._count,
      grossVolumeCents:paid._sum.amountCents??0,
      platformNetRevenueCents:paid._sum.platformFeeCents??0,
      creatorPayablePoolCents:paid._sum.creatorShareCents??0,
      currency:"USD",
      scope:"paid-work-sales"
    };
  }
}
