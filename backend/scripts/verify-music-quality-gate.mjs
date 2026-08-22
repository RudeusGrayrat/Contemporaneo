import { strict as assert } from "node:assert";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DOMParser } from "@xmldom/xmldom";

const require = createRequire(import.meta.url);
const { MusicXmlQualityGateService } = require(
  "../dist/modules/catalog/validation/musicxml-quality-gate.service.js",
);
const root = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(
  join(root, "..", "assets", "demo", "aurora-de-cristal.full.musicxml"),
  "utf8",
);
const gate = new MusicXmlQualityGateService();

function evaluate(xml) {
  const document = new DOMParser().parseFromString(xml, "application/xml");
  return gate.evaluate(document, "score-partwise");
}

function expectStatus(name, xml, status, issueCode) {
  const report = evaluate(xml);
  assert.equal(report.status, status, name + " should be " + status + ": " + JSON.stringify(report.issues));
  if (issueCode) {
    assert.ok(
      report.issues.some((issue) => issue.code === issueCode),
      name + " should include " + issueCode + ": " + JSON.stringify(report.issues),
    );
  }
  return report;
}

const valid = expectStatus("correct Aurora", source, "valid");
assert.equal(valid.metrics.parts, 6);
assert.equal(valid.metrics.measures, 16);
assert.equal(valid.metrics.notes, 355);

expectStatus(
  "wrong viola preset",
  source.replace("<midi-program>42</midi-program>", "<midi-program>74</midi-program>"),
  "blocked",
  "instrument.program-mismatch",
);

expectStatus(
  "wrong Bb clarinet transposition",
  source.replace("<chromatic>-2</chromatic>", "<chromatic>0</chromatic>"),
  "blocked",
  "instrument.transposition-mismatch",
);

expectStatus(
  "wrong transposed key",
  source.replace(
    /(<part id="P2">[\s\S]*?<fifths>)1(<\/fifths>)/,
    "$1-1$2",
  ),
  "blocked",
  "pitch.transposed-key-mismatch",
);

expectStatus(
  "unplayable viola note",
  source.replace(
    /(<part id="P4">[\s\S]*?<octave>)3(<\/octave>)/,
    "$11$2",
  ),
  "blocked",
  "instrument.unplayable-range",
);

expectStatus(
  "incomplete internal measure",
  source.replace(
    /(<part id="P3">[\s\S]*?<measure number="2">[\s\S]*?)<note>[\s\S]*?<\/note>/,
    "$1",
  ),
  "blocked",
  "rhythm.measure-underfull",
);

expectStatus(
  "collapsed ensemble stage",
  source.replace(/<pan>[^<]+<\/pan>/g, "<pan>0</pan>"),
  "warning",
  "mix.collapsed-stage",
);

console.log(JSON.stringify({
  validFixture: { status: valid.status, metrics: valid.metrics },
  blockedRegressions: 5,
  warningRegressions: 1,
  result: "music quality gate verified",
}));
