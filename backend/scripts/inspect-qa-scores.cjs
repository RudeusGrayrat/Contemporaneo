const fs = require("node:fs");
const path = require("node:path");
const { MusicFileValidatorService } = require("../dist/modules/catalog/validation/music-file-validator.service");
const { MusicXmlQualityGateService } = require("../dist/modules/catalog/validation/musicxml-quality-gate.service");

const validator = new MusicFileValidatorService(
  { getOrThrow: (key) => key.includes("MaxFileBytes") ? 25 * 1024 * 1024 : 2 },
  new MusicXmlQualityGateService(),
);
const directory = path.join(__dirname, "../../frontend/public/qa-scores");
const reports = {};
for (const name of fs.readdirSync(directory).filter((file) => file.endsWith(".musicxml"))) {
  const buffer = fs.readFileSync(path.join(directory, name));
  try {
    const result = validator.validate("score", { originalname: name, buffer, size: buffer.length });
    const quality = result.report.quality;
    const { status, metrics, summary, issues } = quality;
    reports[path.basename(name, ".musicxml")] = {
      status, metrics, summary, issues: issues.filter(item => item.severity !== "info").slice(0, 8),
    };
    console.log(JSON.stringify({
      file: name, status: quality.status, metrics: quality.metrics,
      issues: quality.summary, firstIssues: quality.issues.slice(0, 3).map(({ code, severity }) => ({ code, severity })),
    }));
  } catch (error) {
    console.log(JSON.stringify({ file: name, error: error.message }));
    process.exitCode = 1;
  }
}
if (process.argv.includes("--reports") && !process.exitCode) {
  fs.writeFileSync(path.join(directory, "reports.json"), JSON.stringify(reports, null, 2) + "\n");
}
