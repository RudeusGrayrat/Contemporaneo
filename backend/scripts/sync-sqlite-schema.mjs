import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, unlinkSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { DatabaseSync } from "node:sqlite";

const databaseUrl = process.env.DATABASE_URL ?? "file:./dev.db";
const relativePath = databaseUrl.replace(/^file:/, "");
const dbPath = join(process.cwd(), "prisma", relativePath);
const shouldReset = process.argv.includes("--reset");

mkdirSync(dirname(dbPath), { recursive: true });
if (shouldReset && existsSync(dbPath)) {
  unlinkSync(dbPath);
}

const databaseExists = existsSync(dbPath);
const databaseRelativePath = relative(process.cwd(), dbPath).replaceAll("\\", "/");
const args = [
  "prisma",
  "migrate",
  "diff",
  ...(databaseExists ? ["--from-url", "file:./" + databaseRelativePath] : ["--from-empty"]),
  "--to-schema-datamodel",
  "prisma/schema.prisma",
  "--script",
];

const corepack = process.platform === "win32" ? "corepack.cmd" : "corepack";
const sql = execFileSync(corepack, ["pnpm", ...args], {
  cwd: process.cwd(),
  encoding: "utf8",
  env: process.env,
  shell: process.platform === "win32",
});

if (!sql.trim() || /-- This is an empty migration\./i.test(sql)) {
  console.log("SQLite schema is already synchronized at " + dbPath);
  process.exit(0);
}

let backupPath = null;
if (databaseExists) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  backupPath = dbPath + ".backup-" + timestamp;
  copyFileSync(dbPath, backupPath);
}

const database = new DatabaseSync(dbPath);
const integrityBefore = database.prepare("PRAGMA integrity_check;").get();
if (integrityBefore?.integrity_check !== "ok") {
  database.close();
  throw new Error("SQLite integrity check failed before migration.");
}

try {
  database.exec("PRAGMA foreign_keys = OFF;");
  database.exec("BEGIN IMMEDIATE;");
  database.exec(sql);

  const foreignKeyIssues = database.prepare("PRAGMA foreign_key_check;").all();
  if (foreignKeyIssues.length) {
    throw new Error("Foreign key check failed after schema migration.");
  }

  const integrityAfter = database.prepare("PRAGMA integrity_check;").get();
  if (integrityAfter?.integrity_check !== "ok") {
    throw new Error("SQLite integrity check failed after schema migration.");
  }

  database.exec("COMMIT;");
  database.exec("PRAGMA foreign_keys = ON;");
} catch (error) {
  try {
    database.exec("ROLLBACK;");
  } catch {
    // The transaction may already be closed.
  }
  database.exec("PRAGMA foreign_keys = ON;");
  database.close();
  throw error;
}

database.close();
console.log("SQLite schema synced at " + dbPath);
if (backupPath) console.log("Pre-migration backup created at " + backupPath);
