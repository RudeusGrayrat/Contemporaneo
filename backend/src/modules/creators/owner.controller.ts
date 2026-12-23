import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  Get,
  Injectable,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { AuthenticatedRequest, SafeUser } from "../../common/types/auth.types";
import { PrismaService } from "../../database/prisma.service";

@Injectable()
export class OwnerGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    const owner = process.env.SUPERADMIN_USER_ID?.trim();
    const { user } = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return Boolean(owner && user && owner === user.id);
  }
}
class Price {
  @IsInt() @Min(50) @Max(1000000) priceCents!: number;
}
class Plan extends Price {
  @IsBoolean() isActive!: boolean;
}
class Gift {
  @IsString() @MinLength(2) @MaxLength(255) recipient!: string;
  @IsIn(["plus", "pro"]) tier!: string;
  @IsInt() @Min(1) @Max(366) days!: number;
}
class ConcertInput {
  @IsString() @MinLength(2) @MaxLength(120) title!: string;
  @IsString() @MinLength(2) @MaxLength(100) presenter!: string;
  @IsISO8601({ strict: true }) startsAt!: string;
  @IsBoolean() published!: boolean;
  @IsOptional()
  @IsUrl({ protocols: ["https"], require_protocol: true, disallow_auth: true })
  @MaxLength(500)
  link?: string;
}

@Controller("economy/owner")
@UseGuards(JwtAuthGuard, OwnerGuard)
export class OwnerController {
  constructor(private db: PrismaService) {}
  @Get()
  async dashboard() {
    const [plans, works, gifts, events, orders, paid, sales, tests, history] = await Promise.all([
      this.db.membershipPlan.findMany({ orderBy: { priceCents: "asc" } }),
      this.db.work.findMany({
        where: { status: "published", priceCents: { gt: 0 } },
        select: { slug: true, title: true, priceCents: true },
        orderBy: { title: "asc" },
      }),
      this.db.subscription.findMany({
        where: { provider: "gift", status: "active", currentPeriodEnd: { gt: new Date() } },
        include: { user: { select: { username: true } }, plan: { select: { name: true } } },
        orderBy: { currentPeriodEnd: "asc" },
      }),
      this.db.concert.findMany({ orderBy: { startsAt: "asc" } }),
      this.db.checkout.findMany({
        take: 50,
        orderBy: { createdAt: "desc" },
        include: { buyer: { select: { username: true } } },
      }),
      this.db.workPurchase.aggregate({
        where: {
          status: "paid",
          provider: { notIn: ["sandbox", "simulator", "paypal-sandbox"] },
          currency: "USD",
        },
        _sum: { amountCents: true, creatorShareCents: true, platformFeeCents: true },
        _count: true,
      }),
      this.db.workPurchase.findMany({
        where: {
          status: "paid",
          provider: { notIn: ["sandbox", "simulator", "paypal-sandbox"] },
          currency: "USD",
        },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true,
          createdAt: true,
          amountCents: true,
          platformFeeCents: true,
          creatorShareCents: true,
          work: { select: { title: true } },
          buyer: { select: { username: true } },
        },
      }),
      this.db.checkout.count(),
      this.db.auditLog.findMany({
        where: { action: { startsWith: "owner." } },
        take: 12,
        orderBy: { createdAt: "desc" },
      }),
    ]);
    return { plans, works, gifts, events, orders, paid, sales, tests, history };
  }
  @Patch("plans/:code")
  async plan(@CurrentUser() actor: SafeUser, @Param("code") code: string, @Body() data: Plan) {
    if (!["plus", "pro"].includes(code))
      throw new BadRequestException("Solo se modifican los planes de pago.");
    await this.db.$transaction([
      this.db.membershipPlan.update({
        where: { code },
        data: { priceCents: data.priceCents, isActive: data.isActive },
      }),
      this.db.auditLog.create({
        data: {
          actorId: actor.id,
          action: "owner.plan",
          targetType: "plan",
          targetId: code,
          metadata: { ...data },
        },
      }),
    ]);
    return { ok: true };
  }
  @Patch("works/:slug")
  async price(@CurrentUser() actor: SafeUser, @Param("slug") slug: string, @Body() data: Price) {
    await this.db.$transaction([
      this.db.work.update({
        where: { slug, status: "published", priceCents: { gt: 0 } },
        data: { priceCents: data.priceCents },
      }),
      this.db.auditLog.create({
        data: {
          actorId: actor.id,
          action: "owner.price",
          targetType: "work",
          targetId: slug,
          metadata: { ...data },
        },
      }),
    ]);
    return { ok: true };
  }
  @Post("gifts")
  async gift(@CurrentUser() actor: SafeUser, @Body() data: Gift) {
    const key = data.recipient.trim().toLowerCase();
    const user = await this.db.user.findUnique({
      where: key.includes("@") ? { email: key } : { username: key },
      select: { id: true, username: true },
    });
    const plan = await this.db.membershipPlan.findFirst({ where: { tier: data.tier, isActive: true } });
    if (!user || !plan) throw new NotFoundException("Comprueba la cuenta y que el plan esté activo.");
    const until = new Date(Date.now() + data.days * 86400000);
    await this.db.$transaction(
      async (tx) => {
        if (
          await tx.subscription.findFirst({
            where: {
              userId: user.id,
              provider: "gift",
              status: "active",
              currentPeriodEnd: { gt: new Date() },
            },
          })
        )
          throw new BadRequestException("Esta cuenta ya tiene un regalo vigente.");
        const gift = await tx.subscription.create({
          data: { userId: user.id, planId: plan.id, currentPeriodEnd: until, provider: "gift" },
        });
        await tx.notification.create({
          data: {
            userId: user.id,
            type: "membership.gift",
            title: "Recibiste un regalo",
            body: "Disfruta de " + plan.name + " durante " + data.days + " días, sin renovación ni cobro.",
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.id,
            action: "owner.gift",
            targetType: "subscription",
            targetId: gift.id,
            metadata: { username: user.username, days: data.days, plan: plan.name },
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
    return { ok: true };
  }
  @Patch("gifts/:id")
  async revoke(@CurrentUser() actor: SafeUser, @Param("id") id: string) {
    await this.db.$transaction(async (tx) => {
      const result = await tx.subscription.updateMany({
        where: { id, provider: "gift", status: "active" },
        data: { status: "revoked", currentPeriodEnd: new Date() },
      });
      if (!result.count) throw new NotFoundException();
      await tx.auditLog.create({
        data: { actorId: actor.id, action: "owner.revoke", targetType: "subscription", targetId: id },
      });
    });
    return { ok: true };
  }
  @Post("events")
  create(@CurrentUser() u: SafeUser, @Body() body: ConcertInput) {
    return this.event(u, body);
  }
  @Patch("events/:id")
  update(@CurrentUser() u: SafeUser, @Body() body: ConcertInput, @Param("id") id: string) {
    return this.event(u, body, id);
  }
  private async event(actor: SafeUser, body: ConcertInput, id?: string) {
    const data = {
      ...body,
      title: body.title.trim(),
      presenter: body.presenter.trim(),
      startsAt: new Date(body.startsAt),
      link: body.link || null,
    };
    if (!data.title || !data.presenter) throw new BadRequestException();
    return this.db.$transaction(async (tx) => {
      const entry = id ? await tx.concert.update({ where: { id }, data }) : await tx.concert.create({ data });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: "owner.event",
          targetType: "concert",
          targetId: entry.id,
          metadata: { title: entry.title, published: entry.published },
        },
      });
      return { ok: true };
    });
  }
}
