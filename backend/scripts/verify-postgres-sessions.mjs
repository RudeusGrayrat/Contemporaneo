import "dotenv/config";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const database = new URL(process.env.DATABASE_URL);
if (!["localhost", "127.0.0.1", "::1"].includes(database.hostname)) throw new Error("La prueba solo admite PostgreSQL local.");
const prisma = new PrismaClient();
const base = process.env.TEST_API_URL || "http://localhost:4117/api";
const ids = [];
const suffix = randomBytes(6).toString("hex");
async function call(path, { token, method = "GET", data } = {}) {
  const response = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(data ? { "Content-Type": "application/json" } : {}) }, ...(data ? { body: JSON.stringify(data) } : {}) });
  const body = await response.json();
  return { status: response.status, body };
}
try {
  async function register(index) {
    const result = await call("/auth/register", { method: "POST", data: { displayName: "Prueba automatizada", username: `test_${suffix}_${index}`, email: `test_${suffix}_${index}@example.invalid`, password: "test-password-123" } });
    assert.equal(result.status, 201, JSON.stringify(result.body));
    ids.push(result.body.user.id);
    return result.body;
  }
  const first = await register(1);
  const second = await register(2);
  const login = await call("/auth/login", { method: "POST", data: { email: first.user.email, password: "test-password-123" } });
  assert.equal(login.status, 201);
  const token = login.body.token;
  assert.equal((await call("/profile")).status, 401);
  assert.equal((await call("/admin/users", { token })).status, 403);
  const admin = await call("/auth/login", { method: "POST", data: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } });
  assert.equal(admin.status, 201, "No se pudo autenticar al administrador configurado para la prueba.");
  assert.equal((await call("/admin/users", { token: admin.body.token })).status, 200);
  const activated = await call(`/admin/users/${second.user.id}/creator`, { token: admin.body.token, method: "PATCH" });
  assert.equal(activated.status, 200);
  assert.ok(activated.body.user.roles.includes("creator"));
  assert.equal((await call("/profile", { token, method: "PATCH", data: { headline: "Ensayo real" } })).status, 200);
  assert.equal((await call("/profile", { token })).body.profile.headline, "Ensayo real");
  const manifest = await call("/playback/works/contemporaneo-demo/manifest", { token });
  assert.equal(manifest.status, 200, JSON.stringify(manifest.body));
  const { work, edition } = manifest.body;
  assert.equal((await call("/favorites", { token, method: "POST", data: { workId: work.id } })).status, 201);
  assert.equal((await call("/favorites", { token })).body.works.length, 1);
  assert.equal((await call("/favorites", { token: second.token })).body.works.length, 0);
  const path = `/study/${encodeURIComponent(work.slug)}/${encodeURIComponent(edition.id)}`;
  assert.equal((await call(`${path}/progress`, { token, method: "PUT", data: { positionMs: 1200, tickPosition: 20, playbackSpeed: 0.8 } })).status, 200);
  const note = await call(`${path}/annotations`, { token, method: "POST", data: { measure: 2, body: "Practicar" } });
  assert.equal(note.status, 201, JSON.stringify(note.body));
  const own = await call(path, { token });
  assert.equal(own.body.progress.positionMs, 1200);
  assert.equal(own.body.annotations.length, 1);
  const other = await call(path, { token: second.token });
  assert.equal(other.body.progress, null);
  assert.equal(other.body.annotations.length, 0);
  await call(`${path}/annotations/${note.body.annotation.id}`, { token: second.token, method: "DELETE" });
  assert.equal((await call(path, { token })).body.annotations.length, 1);
  assert.equal((await call(`${path}/annotations/${note.body.annotation.id}`, { token, method: "DELETE" })).status, 200);
  assert.equal((await call("/favorites", { token, method: "DELETE", data: { workId: work.id } })).status, 200);
  console.log("PostgreSQL: registro, login, perfil, favoritos, estudio y aislamiento de usuarios verificados.");
} finally {
  for (const id of ids) await prisma.user.deleteMany({ where: { id, email: { contains: suffix, endsWith: "@example.invalid" } } });
  await prisma.$disconnect();
}
