import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { readFile, unlink } from "node:fs/promises";
import { resolve } from "node:path";

const prisma = new PrismaClient();
const api = process.env.TEST_API_URL || "http://localhost:3105";
let workId = null;

async function request(path, init = {}) {
  const response = await fetch(api + path, init);
  const text = await response.text();
  let payload = {};
  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    payload = { message: text };
  }
  if (!response.ok) {
    throw new Error(init.method + " " + path + " failed (" + response.status + "): " + JSON.stringify(payload));
  }
  return payload;
}

async function expectFailure(path, expectedStatus, init = {}) {
  const response = await fetch(api + path, init);
  const text = await response.text();
  let payload = {};
  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    payload = { message: text };
  }
  if (response.status !== expectedStatus) {
    throw new Error(
      init.method + " " + path + " expected " + expectedStatus + " but received " + response.status + ": " + JSON.stringify(payload),
    );
  }
  return payload;
}

async function uploadVersion(editionId, token, score, filename) {
  const form = new FormData();
  form.append("score", new Blob([score], {
    type: "application/vnd.recordare.musicxml+xml",
  }), filename);
  return request("/api/creator/catalog/editions/" + editionId + "/versions", {
    method: "POST",
    headers: { Authorization: "Bearer " + token },
    body: form,
  });
}

async function cleanup() {
  if (!workId) return;
  const assets = await prisma.asset.findMany({
    where: { edition: { workId } },
    select: { storageKey: true, storageProvider: true },
  });
  const storageRoot = resolve(process.cwd(), process.env.PRIVATE_STORAGE_ROOT || "storage/private");
  for (const asset of assets) {
    if (asset.storageProvider !== "local") continue;
    await unlink(resolve(storageRoot, asset.storageKey)).catch(() => undefined);
  }
  await prisma.work.deleteMany({ where: { id: workId } });
}

try {
  const login = await request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    }),
  });
  const headers = {
    Authorization: "Bearer " + login.token,
    "Content-Type": "application/json",
  };
  const stamp = Date.now();
  const work = await request("/api/creator/catalog/works", {
    method: "POST",
    headers,
    body: JSON.stringify({
      title: "Pipeline E2E " + stamp,
      summary: "Obra temporal para verificar ediciones derivadas y analisis MusicXML.",
      composer: "Contemporaneo QA",
      arranger: "Contemporaneo QA",
      instrument: "Ensamble de camara",
      level: "advanced",
      tempo: 78,
      musicalKey: "Dm",
      timeSignature: "4/4",
      accessTier: "free",
      licenseCode: "platform-standard",
      tags: ["e2e", "musicxml"],
    }),
  });
  workId = work.id;
  const sourceEdition = work.editions[0];

  const created = await request("/api/creator/catalog/works/" + workId + "/editions", {
    method: "POST",
    headers,
    body: JSON.stringify({
      title: "Arreglo multiinstrumental verificado",
      instrument: "Flauta, clarinete, cuerdas y piano",
      accessTier: "free",
      sourceEditionId: sourceEdition.id,
    }),
  });

  const score = await readFile(resolve(process.cwd(), "assets/demo/aurora-de-cristal.full.musicxml"));
  const invalidText = score.toString("utf8").replace(
    "<midi-program>42</midi-program>",
    "<midi-program>74</midi-program>",
  );
  if (invalidText === score.toString("utf8")) {
    throw new Error("Could not create the deterministic invalid MusicXML fixture.");
  }

  const blockedUpload = await uploadVersion(
    sourceEdition.id,
    login.token,
    Buffer.from(invalidText, "utf8"),
    "aurora-invalid-viola-preset.musicxml",
  );
  const blockedIssueCodes = blockedUpload.version.validationReport.quality.issues.map((issue) => issue.code);
  if (
    blockedUpload.version.validationStatus !== "blocked" ||
    blockedUpload.version.validationReport.quality.status !== "blocked" ||
    !blockedIssueCodes.includes("instrument.program-mismatch")
  ) {
    throw new Error("Invalid MusicXML was not blocked: " + JSON.stringify(blockedUpload.version.validationReport.quality));
  }

  await expectFailure("/api/creator/catalog/works/" + workId + "/submit", 400, {
    method: "POST",
    headers: { Authorization: "Bearer " + login.token },
  });

  const uploaded = await uploadVersion(
    sourceEdition.id,
    login.token,
    score,
    "aurora-de-cristal.full.musicxml",
  );
  const workspace = await request("/api/creator/catalog/works/" + workId, {
    headers: { Authorization: "Bearer " + login.token },
  });
  const edition = workspace.work.editions.find((item) => item.id === sourceEdition.id);
  const derivedEdition = workspace.work.editions.find((item) => item.id === created.edition.id);
  const submitted = await request("/api/creator/catalog/works/" + workId + "/submit", {
    method: "POST",
    headers: { Authorization: "Bearer " + login.token },
  });
  const published = await request("/api/admin/catalog/works/" + workId + "/publish", {
    method: "PATCH",
    headers: { Authorization: "Bearer " + login.token },
  });

  const result = {
    origin: derivedEdition.origin,
    sourceEditionLinked: derivedEdition.sourceEditionId === sourceEdition.id,
    blockedVersionRejected: blockedUpload.version.validationStatus === "blocked",
    validationStatus: uploaded.version.validationStatus,
    qualityStatus: uploaded.version.validationReport.quality.status,
    qualityErrors: uploaded.version.validationReport.quality.summary.errors,
    partCount: edition.parts.length,
    measures: Math.max(...edition.parts.map((part) => part.measureCount)),
    previewGenerated: uploaded.version.assets.some((asset) => asset.code === "score-preview"),
    submitted: submitted.work.status === "review",
    published: published.work.status === "published",
  };
  if (
    result.origin !== "manual-arrangement" ||
    !result.sourceEditionLinked ||
    !result.blockedVersionRejected ||
    result.validationStatus !== "valid" ||
    result.qualityStatus !== "valid" ||
    result.qualityErrors !== 0 ||
    result.partCount !== 6 ||
    result.measures !== 16 ||
    !result.previewGenerated ||
    !result.submitted ||
    !result.published
  ) {
    throw new Error("Music pipeline verification failed: " + JSON.stringify(result));
  }
  console.log(JSON.stringify(result));
} finally {
  await cleanup();
  await prisma.$disconnect();
}