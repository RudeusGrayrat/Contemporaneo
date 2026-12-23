import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  ServiceUnavailableException,
  UseGuards,
} from "@nestjs/common";
import { IsIn, IsInt, IsString, MaxLength, Min } from "class-validator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { SafeUser } from "../../common/types/auth.types";
import { PrismaService } from "../../database/prisma.service";
import { annualPlanCode, annualPlanPrice, monthlyPlanCode } from "../memberships/pricing";

class CreateCheckout {
  @IsIn(["plan", "work"]) kind!: string;
  @IsString() @MaxLength(180) item!: string;
  @IsIn(["simulator", "paypal-sandbox"]) provider!: string;
  @IsInt() @Min(1) amountCents!: number;
}
class Decision {
  @IsIn(["approve", "decline", "cancel"]) action!: string;
}
const paypalReady = () =>
  Boolean(
    process.env.PAYPAL_SANDBOX_CLIENT_ID && process.env.PAYPAL_SANDBOX_SECRET && process.env.APP_PUBLIC_URL,
  );
const api = "https://api-m.sandbox.paypal.com";
type PayPalOrder = {
  id: string;
  status: string;
  links?: { rel: string; href: string }[];
  purchase_units?: {
    custom_id: string;
    payments?: {
      captures?: { id: string; status: string; amount: { value: string; currency_code: string } }[];
    };
  }[];
};

async function paypal(path: string, id: string, body: object) {
  if (!paypalReady()) throw new ServiceUnavailableException("PayPal Sandbox no está configurado.");
  const auth = Buffer.from(
    process.env.PAYPAL_SANDBOX_CLIENT_ID + ":" + process.env.PAYPAL_SANDBOX_SECRET,
  ).toString("base64");
  const token = await fetch(api + "/v1/oauth2/token", {
    method: "POST",
    headers: { Authorization: "Basic " + auth },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
    signal: AbortSignal.timeout(9000),
  });
  if (!token.ok) throw new ServiceUnavailableException("No se pudo conectar con PayPal Sandbox.");
  const { access_token } = (await token.json()) as { access_token: string };
  const res = await fetch(api + "/v2/checkout/orders" + path, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + access_token,
      "PayPal-Request-Id": id,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new BadRequestException("PayPal no confirmó la operación. Revisa tu cuenta de pruebas.");
  return (await res.json()) as PayPalOrder;
}

@Controller("economy/checkout")
@UseGuards(JwtAuthGuard)
export class CheckoutController {
  constructor(private db: PrismaService) {}
  private async quote(kind: string, item: string) {
    if (kind === "plan") {
      const directPlan = await this.db.membershipPlan.findFirst({
        where: { code: item, priceCents: { gt: 0 }, isActive: true },
      });
      if (directPlan)
        return {
          kind,
          item,
          title: `Plan ${directPlan.name}`,
          amountCents: directPlan.priceCents,
          currency: directPlan.currency,
          paypal: paypalReady(),
        };

      const monthlyCode = monthlyPlanCode(item);
      if (monthlyCode) {
        const monthlyPlan = await this.db.membershipPlan.findFirst({
          where: { code: monthlyCode, billingInterval: "month", priceCents: { gt: 0 }, isActive: true },
        });
        if (monthlyPlan && annualPlanCode(monthlyPlan.code) === item)
          return {
            kind,
            item,
            title: `Plan ${monthlyPlan.name} anual`,
            amountCents: annualPlanPrice(monthlyPlan.priceCents),
            currency: monthlyPlan.currency,
            paypal: paypalReady(),
          };
      }
    } else if (kind === "work") {
      const work = await this.db.work.findFirst({
        where: { slug: item, status: "published", visibility: "public", priceCents: { gt: 0 } },
      });
      if (work?.priceCents)
        return {
          kind,
          item,
          title: work.title,
          amountCents: work.priceCents,
          currency: "USD",
          paypal: paypalReady(),
        };
    }
    throw new NotFoundException("Este producto ya no está disponible.");
  }
  @Get("quote/:kind/:item")
  details(@Param("kind") kind: string, @Param("item") item: string) {
    return this.quote(kind, item);
  }
  @Get("history")
  history(@CurrentUser() u: SafeUser) {
    return this.db.checkout.findMany({ where: { buyerId: u.id }, orderBy: { createdAt: "desc" }, take: 30 });
  }
  @Get(":id")
  async find(@CurrentUser() u: SafeUser, @Param("id") id: string) {
    const order = await this.db.checkout.findFirst({ where: { id, buyerId: u.id } });
    if (!order) throw new NotFoundException("No encontramos la operación.");
    return order;
  }
  @Post()
  async start(@CurrentUser() u: SafeUser, @Body() input: CreateCheckout) {
    const { kind, item, title, amountCents, currency } = await this.quote(input.kind, input.item);
    if (input.amountCents !== amountCents)
      throw new BadRequestException("El precio cambió. Actualiza el resumen.");
    if (
      (await this.db.checkout.count({
        where: { buyerId: u.id, createdAt: { gt: new Date(Date.now() - 60000) } },
      })) >= 12
    )
      throw new BadRequestException("Espera un minuto e inténtalo de nuevo.");
    const order = await this.db.checkout.create({
      data: { buyerId: u.id, kind, item, title, amountCents, currency, provider: input.provider },
    });
    if (input.provider === "simulator") return order;
    const url = process.env.APP_PUBLIC_URL?.replace(/\/$/, "") + "/pago?orden=" + order.id;
    try {
      const remote = await paypal("", order.id, {
        intent: "CAPTURE",
        purchase_units: [
          {
            custom_id: order.id,
            description: title.slice(0, 110),
            amount: { value: (amountCents / 100).toFixed(2), currency_code: currency },
          },
        ],
        payment_source: {
          paypal: {
            experience_context: {
              shipping_preference: "NO_SHIPPING",
              user_action: "PAY_NOW",
              return_url: url,
              cancel_url: url + "&cancelado=1",
            },
          },
        },
      });
      const redirect = remote.links?.find((l) => ["payer-action", "approve"].includes(l.rel))?.href;
      if (!remote.id || !redirect || new URL(redirect).origin !== "https://www.sandbox.paypal.com")
        throw new ServiceUnavailableException("Falta el enlace de PayPal.");
      await this.db.checkout.update({ where: { id: order.id }, data: { reference: remote.id } });
      return { ...order, redirect };
    } catch (error) {
      await this.db.checkout.update({ where: { id: order.id }, data: { status: "failed" } });
      throw error;
    }
  }
  @Post(":id")
  async decide(@CurrentUser() u: SafeUser, @Param("id") id: string, @Body() input: Decision) {
    const order = await this.find(u, id);
    if (order.status !== "pending") return order;
    const status = { cancel: "cancelled", decline: "declined", approve: "approved" }[input.action];
    if (Date.now() - order.createdAt.getTime() > 1800000) {
      await this.db.checkout.updateMany({ where: { id, status: "pending" }, data: { status: "expired" } });
      return this.find(u, id);
    }
    let capture: string | null = null;
    if (order.provider === "paypal-sandbox" && status === "approved") {
      if (!order.reference) throw new BadRequestException("Falta la referencia.");
      const remote = await paypal(
        "/" + encodeURIComponent(order.reference) + "/capture",
        id + "-capture",
        {},
      );
      const unit = remote.purchase_units?.[0],
        payment = unit?.payments?.captures?.[0];
      if (
        remote.id !== order.reference ||
        remote.status !== "COMPLETED" ||
        unit?.custom_id !== id ||
        !payment?.id ||
        payment.status !== "COMPLETED" ||
        payment.amount.currency_code !== order.currency ||
        payment.amount.value !== (order.amountCents / 100).toFixed(2)
      )
        throw new BadRequestException("No se pudo validar la confirmación de PayPal.");
      capture = payment.id;
    }
    // Test receipts live in Checkout only. They never confer an entitlement.
    await this.db.checkout.updateMany({
      where: { id, buyerId: u.id, status: "pending" },
      data: { status, capture },
    });
    return this.find(u, id);
  }
}
