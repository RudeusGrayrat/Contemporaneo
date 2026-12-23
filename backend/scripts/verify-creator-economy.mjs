import "dotenv/config";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const api = process.env.TEST_API_URL || "http://localhost:4001";
let userId = null;

try {
  const stamp = Date.now();
  const email = `qa-beginner-${stamp}@test.local`;
  const username = `qabeg${String(stamp).slice(-6)}`;

  const regRes = await fetch(`${api}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      displayName: "QA Aficionado",
      username,
      email,
      password: "Password123!",
      experienceLevel: "beginner",
    }),
  });
  const reg = await regRes.json();
  assert.equal(regRes.status, 201);
  userId = reg.user.id;
  assert.equal(reg.user.experienceLevel, "beginner");

  await prisma.work.updateMany({
    where: { slug: "contemporaneo-demo", priceCents: null },
    data: { priceCents: 399 },
  });

  const beforeManifest = await fetch(`${api}/api/playback/works/contemporaneo-demo/manifest`, {
    headers: { Authorization: `Bearer ${reg.token}` },
  }).then((r) => r.json());
  assert.equal(beforeManifest.capabilities.canPlayFull, false);
  assert.equal(beforeManifest.viewer.experienceLevel, "beginner");

  const buyRes = await fetch(`${api}/api/economy/works/contemporaneo-demo/purchase`, {
    method: "POST",
    headers: { Authorization: `Bearer ${reg.token}` },
  });
  const buy = await buyRes.json();
  assert.equal(buyRes.ok, true);
  assert.equal(buy.purchase.amountCents, 399);
  assert.equal(buy.purchase.creatorShareCents, 279);
  assert.equal(buy.purchase.platformFeeCents, 120);

  const afterManifest = await fetch(`${api}/api/playback/works/contemporaneo-demo/manifest`, {
    headers: { Authorization: `Bearer ${reg.token}` },
  }).then((r) => r.json());
  assert.equal(afterManifest.capabilities.canPlayFull, true);
  assert.equal(afterManifest.work.hasPurchased, true);

  console.log(
    JSON.stringify({
      experienceLevel: reg.user.experienceLevel,
      amountCents: buy.purchase.amountCents,
      creatorShare70: buy.purchase.creatorShareCents,
      platformFee30: buy.purchase.platformFeeCents,
      unlockedFullScore: afterManifest.capabilities.canPlayFull,
    }),
  );
} finally {
  if (userId) {
    await prisma.notification.deleteMany({
      where: { type: "economy.sale", body: { contains: "QA Aficionado" } },
    });
    await prisma.user.deleteMany({ where: { id: userId } });
  }
  await prisma.$disconnect();
}
