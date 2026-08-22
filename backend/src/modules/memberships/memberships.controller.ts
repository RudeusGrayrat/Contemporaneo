import { Controller, Get } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";

@Controller("memberships")
export class MembershipsController {
  constructor(private readonly prisma: PrismaService) {}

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
        features: JSON.parse(plan.features) as string[],
      })),
      note: "Creator mode is not a membership plan. It is a monetization capability granted separately.",
    };
  }
}
