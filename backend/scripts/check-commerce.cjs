/** Run after compiling backend. Uses a private, temporary schema in local PostgreSQL only. */
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
process.chdir(path.resolve(__dirname, ".."));
require("dotenv").config();
const url = new URL(process.env.DATABASE_URL);
assert(["localhost", "127.0.0.1"].includes(url.hostname), "Only a local test database is allowed");
const schema = "qa_ct_" + randomBytes(10).toString("hex");
url.searchParams.set("schema", schema);
const pwd = randomBytes(22).toString("hex");
Object.assign(process.env, {
  DATABASE_URL: url.href,
  SUPERADMIN_USER_ID: "",
  JWT_SECRET: randomBytes(40).toString("hex"),
  ADMIN_USERNAME: "editor",
  ADMIN_EMAIL: "editor@example.test",
  ADMIN_PASSWORD: pwd,
  APP_PUBLIC_URL: "http://localhost:3002",
  GOOGLE_CLIENT_ID: "demo",
  GOOGLE_CLIENT_SECRET: "demo",
  RESEND_API_KEY: "demo",
  MAIL_FROM: "demo@example.test",
  PAYPAL_SANDBOX_SECRET: "demo",
  PAYPAL_SANDBOX_CLIENT_ID: "demo",
});
const { PrismaClient } = require("@prisma/client");
const { NestFactory } = require("@nestjs/core");
const { ValidationPipe } = require("@nestjs/common");
const { AppModule } = require("../dist/app.module");
const db = new PrismaClient();
const realFetch = global.fetch;
let mail,
  remote,
  google = "owner";
global.fetch = async (url, options) => {
  if (url === "https://oauth2.googleapis.com/token") return Response.json({ access_token: "test" });
  if (url === "https://openidconnect.googleapis.com/v1/userinfo")
    return Response.json({ sub: "google-" + google, email: google + "@example.test", email_verified: true });
  if (url === "https://api.resend.com/emails") {
    mail = JSON.parse(options.body).text.split("#")[1].split("\n")[0];
    return Response.json({ id: "ok" });
  }
  if (url === "https://api-m.sandbox.paypal.com/v1/oauth2/token")
    return Response.json({ access_token: "test" });
  if (url === "https://api-m.sandbox.paypal.com/v2/checkout/orders") {
    remote = JSON.parse(options.body).purchase_units[0];
    return Response.json({
      id: "DEMO",
      links: [{ rel: "payer-action", href: "https://www.sandbox.paypal.com/checkoutnow?token=demo" }],
    });
  }
  if (url === "https://api-m.sandbox.paypal.com/v2/checkout/orders/DEMO/capture")
    return Response.json({
      id: "DEMO",
      status: "COMPLETED",
      purchase_units: [
        {
          custom_id: remote.custom_id,
          payments: { captures: [{ id: "capture", status: "COMPLETED", amount: remote.amount }] },
        },
      ],
    });
  throw Error("Unexpected external call");
};
async function test() {
  let app;
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
    stdio: "pipe",
  });
  try {
    const [where] = await db.$queryRawUnsafe("select current_schema() as name");
    assert.equal(where.name, schema);
    app = await NestFactory.create(AppModule, { logger: ["error"], abortOnError: false });
    app.setGlobalPrefix("api");
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.listen(0, "127.0.0.1");
    await app.get(require("../dist/database/platform-seed.service").PlatformSeedService).run();
    const base = await app.getUrl();
    async function request(route, token, body, status, method = body ? "POST" : "GET") {
      const r = await realFetch(base + "/api/" + route, {
        method,
        body: body ? JSON.stringify(body) : undefined,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
      });
      const data = await r.json();
      assert(
        status ? r.status === status : r.ok,
        route + " " + r.status + " " + (data.message || "unexpected status"),
      );
      return data;
    }
    const register = (name) =>
      request("auth/register", null, {
        username: name,
        email: name + "@example.test",
        displayName: name,
        password: pwd,
      });
    const admin = await request("auth/login", null, { email: "editor@example.test", password: pwd });
    const owner = await register("owner"),
      buyer = await register("buyer");
    const o = owner.token,
      b = buyer.token;
    const dashboard = () => request("economy/owner", o);
    await request("economy/owner", o, null, 403);
    process.env.SUPERADMIN_USER_ID = owner.user.id;
    await request("economy/owner", admin.token, null, 403);
    await request("economy/admin/summary", admin.token, null, 403);
    await request("economy/owner/gifts", admin.token, { recipient: "buyer", tier: "pro", days: 15 }, 403);
    await request("economy/owner", null, null, 401);
    assert.equal((await request("auth/me", o)).user.isOwner, true);
    await request("economy/owner/plans/plus", o, { priceCents: 1299, isActive: true }, 200, "PATCH");
    const q = await request("economy/checkout/quote/plan/plus", b);
    assert.equal(q.amountCents, 1299);
    const draft = { amountCents: q.amountCents, kind: "plan", item: "plus", provider: "simulator" };
    await request("economy/checkout", b, { ...draft, amountCents: 1 }, 400);
    for (const [action, status] of Object.entries({
      approve: "approved",
      decline: "declined",
      cancel: "cancelled",
    })) {
      const t = await request("economy/checkout", b, draft),
        endpoint = "economy/checkout/" + t.id;
      await request(endpoint, o, null, 404);
      assert.equal((await request(endpoint, b, { action })).status, status);
      assert.equal((await request(endpoint, b, { action: "approve" })).status, status);
    }
    const paypal = await request("economy/checkout", b, { ...draft, provider: "paypal-sandbox" });
    const amount = remote.amount.value;
    remote.amount.value = "1.00";
    await request("economy/checkout/" + paypal.id, b, { action: "approve" }, 400);
    remote.amount.value = amount;
    assert.equal(
      (await request("economy/checkout/" + paypal.id, b, { action: "approve" })).status,
      "approved",
    );
    assert.equal((await dashboard()).paid._count, 0);
    assert.equal((await dashboard()).tests, 4);
    const tier = async () => (await request("auth/me", b)).user.subscriptionTier;
    assert.equal(await tier(), "free");
    console.log("OK owner isolation, prices, simulations, PayPal mock, no grants or revenue");
    const gift = { recipient: "buyer", tier: "plus", days: 15 };
    await request("economy/owner/gifts", o, gift);
    await request("economy/owner/gifts", o, gift, 400);
    assert.equal(await tier(), "plus");
    await request("economy/owner/gifts/" + (await dashboard()).gifts[0].id, o, {}, 200, "PATCH");
    assert.equal(await tier(), "free");
    const event = {
      title: "Dúo",
      startsAt: new Date(Date.now() + 86400000).toISOString(),
      presenter: "Test",
      published: false,
    };
    await request("economy/owner/events", o, event);
    assert.equal((await request("memberships/events")).length, 0);
    await request(
      "economy/owner/events/" + (await dashboard()).events[0].id,
      o,
      { ...event, published: true },
      200,
      "PATCH",
    );
    assert.equal((await request("memberships/events")).length, 1);
    console.log("OK gifts and events");
    const code = { code: "mock-code", verifier: "a".repeat(43) };
    await request("auth/google", null, code, 409);
    await request("auth/google/link", o, code);
    assert.equal((await request("auth/google", null, code)).user.id, owner.user.id);
    google = "newuser";
    assert.equal((await request("auth/google", null, code)).user.emailVerified, true);
    await request("auth/verify-request", b, {});
    await request("auth/verify", null, { token: mail });
    await request("auth/verify", null, { token: mail }, 400);
    mail = null;
    await request("auth/forgot", null, { email: "buyer@example.test" });
    for (let i = 0; i < 30 && !mail; i++) await new Promise((r) => setTimeout(r, 50));
    const reset = { token: mail, password: pwd + "x" };
    await request("auth/reset", null, reset);
    await request("auth/reset", null, reset, 400);
    await request("auth/me", b, null, 401);
    await request("auth/password",o,{currentPassword:pwd+"wrong",password:pwd+"y"},400);
    await request("auth/password",o,{currentPassword:pwd,password:pwd+"y"});
    await request("auth/me",o,null,401);
    const renewed=await request("auth/login",null,{email:"owner@example.test",password:pwd+"y"});
    assert.equal((await request("auth/me",renewed.token)).user.isOwner,true);
    console.log("OK Google and email mocks, password change, single use, session revocation");
  } finally {
    if (app) await app.close();
    if (/^qa_ct_[0-9a-f]{20}$/.test(schema))
      await db.$executeRawUnsafe('DROP SCHEMA "' + schema + '" CASCADE');
    await db.$disconnect();
  }
}
test().catch((e) => {
  console.error(e.message.slice(0, 350));
  process.exitCode = 1;
});
