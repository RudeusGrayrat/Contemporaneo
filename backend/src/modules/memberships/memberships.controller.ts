import { Controller, Get } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";

@Controller("memberships")
export class MembershipsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("events")
  events() {
    return this.prisma.concert.findMany({where:{published:true,startsAt:{gte:new Date(Date.now()-4*3600000)}},orderBy:{startsAt:"asc"},take:50});
  }

  @Get("plans")
  async plans() {
    const plans = await this.prisma.membershipPlan.findMany({
      where: { isActive: true },
      orderBy: { priceCents: "asc" },
    });

    return {
      plans: plans.map((plan) => ({
        id: plan.code,
        name: plan.name,
        description: plan.description,
        priceCents: plan.priceCents,
        currency: plan.currency,
        billingInterval: plan.billingInterval,
        tier: plan.tier,
        features: Array.isArray(plan.features) ? plan.features.filter((feature): feature is string => typeof feature === "string") : [],
      })),
      note: "Creator mode is not a membership plan. It is a monetization capability granted separately.",
    };
  }
}
