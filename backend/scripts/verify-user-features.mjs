import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { JwtService } = require("../dist/modules/auth/jwt.service.js");
const { FavoritesController } = require("../dist/modules/users/favorites.controller.js");

const jwt = new JwtService({ get: (key) => key === "app.jwtSecret" ? "test-secret-that-is-long-enough-for-hmac" : 60 });
const token = jwt.sign({ sub: "u1", email: "user@example.com", username: "user", roles: ["user"] }).token;
assert.equal(jwt.verify(token).sub, "u1");
assert.throws(() => jwt.verify(token + ".extra"));
assert.throws(() => jwt.verify("bad.token.value"));

let deletedWhere;
let inserted;
const controller = new FavoritesController({
  work: { findFirst: async ({ where }) => where.id === "public" ? { id: "public" } : null },
  favorite: {
    upsert: async (args) => { inserted = args.create; },
    deleteMany: async (args) => { deletedWhere = args.where; },
  },
});
await controller.add({ id: "u1" }, { workId: "public" });
assert.deepEqual(inserted, { userId: "u1", workId: "public" });
await assert.rejects(() => controller.add({ id: "u1" }, { workId: "private" }));
await controller.remove({ id: "u1" }, { workId: "public" });
assert.deepEqual(deletedWhere, { userId: "u1", workId: "public" });
console.log("JWT y aislamiento de favoritos verificados.");
