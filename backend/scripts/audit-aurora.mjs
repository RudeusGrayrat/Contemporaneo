import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DOMParser } from "@xmldom/xmldom";

const root = dirname(fileURLToPath(import.meta.url));
const scorePath = join(root, "..", "assets", "demo", "aurora-de-cristal.full.musicxml");
const xml = readFileSync(scorePath, "utf8");
const document = new DOMParser({
  onError: (level, message) => {
    if (level === "error" || level === "fatalError") throw new Error(message);
  },
}).parseFromString(xml, "application/xml");

const expected = new Map([
  ["P1", { name: "Flauta", program: 74, range: [60, 96], transpose: 0, key: -1 }],
  ["P2", { name: "Clarinete en Si bemol", program: 72, range: [50, 94], transpose: -2, key: 1 }],
  ["P3", { name: "Violin", program: 41, range: [55, 100], transpose: 0, key: -1 }],
  ["P4", { name: "Viola", program: 42, range: [48, 88], transpose: 0, key: -1 }],
  ["P5", { name: "Violonchelo", program: 43, range: [36, 84], transpose: 0, key: -1 }],
  ["P6", { name: "Piano", program: 1, range: [21, 108], transpose: 0, key: -1 }],
]);

const failures = [];
const report = [];
const directElements = (node) =>
  Array.from({ length: node.childNodes.length }, (_, index) => node.childNodes.item(index))
    .filter((child) => child?.nodeType === 1);
const first = (node, tag) => node.getElementsByTagName(tag).item(0);
const value = (node, tag, fallback = 0) => Number(first(node, tag)?.textContent ?? fallback);
const pitchClass = new Map([["C", 0], ["D", 2], ["E", 4], ["F", 5], ["G", 7], ["A", 9], ["B", 11]]);

function assert(condition, message) {
  if (!condition) failures.push(message);
}

const scoreParts = new Map(
  Array.from(document.getElementsByTagName("score-part")).map((element) => [element.getAttribute("id"), element]),
);
const parts = Array.from(document.getElementsByTagName("part"));
assert(parts.length === 6, "Expected 6 parts, found " + parts.length);
assert(scoreParts.size === 6, "Expected 6 score-part declarations, found " + scoreParts.size);

const pans = new Set();
const tempoOwners = new Set();
let tempoEvents = 0;
let dynamicEvents = 0;
let slurEvents = 0;

for (const part of parts) {
  const id = part.getAttribute("id");
  const specification = expected.get(id);
  const declaration = scoreParts.get(id);
  assert(Boolean(specification), "Unexpected part " + id);
  assert(Boolean(declaration), "Missing declaration for " + id);
  if (!specification || !declaration) continue;

  const midi = first(declaration, "midi-instrument");
  const program = value(midi, "midi-program");
  const pan = value(midi, "pan");
  const volume = value(midi, "volume");
  pans.add(pan);
  assert(program === specification.program, specification.name + " uses MIDI program " + program);
  assert(volume >= 40 && volume <= 100, specification.name + " has unsafe volume " + volume);

  const transpose = value(part, "chromatic");
  const writtenKey = value(part, "fifths");
  assert(transpose === specification.transpose, specification.name + " transpose is " + transpose);
  assert(writtenKey === specification.key, specification.name + " written key is " + writtenKey);

  const measures = Array.from(part.getElementsByTagName("measure"));
  assert(measures.length === 16, specification.name + " has " + measures.length + " measures");

  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  let noteCount = 0;

  for (const measure of measures) {
    let cursor = 0;
    let furthest = 0;
    for (const child of directElements(measure)) {
      if (child.nodeName === "backup") {
        cursor -= value(child, "duration");
        assert(cursor >= 0, specification.name + " measure " + measure.getAttribute("number") + " backs up before zero");
        continue;
      }
      if (child.nodeName === "forward") {
        cursor += value(child, "duration");
        furthest = Math.max(furthest, cursor);
        continue;
      }
      if (child.nodeName !== "note") continue;

      const duration = value(child, "duration");
      const isChord = child.getElementsByTagName("chord").length > 0;
      if (!isChord) cursor += duration;
      furthest = Math.max(furthest, cursor);

      const pitch = first(child, "pitch");
      if (!pitch) continue;
      const step = first(pitch, "step")?.textContent;
      const octave = value(pitch, "octave");
      const alter = value(pitch, "alter");
      const writtenMidi = (octave + 1) * 12 + (pitchClass.get(step) ?? 0) + alter;
      const soundingMidi = writtenMidi + transpose;
      min = Math.min(min, soundingMidi);
      max = Math.max(max, soundingMidi);
      noteCount += 1;
    }
    assert(furthest === 16, specification.name + " measure " + measure.getAttribute("number") + " lasts " + furthest + "/16");
  }

  for (const sound of Array.from(part.getElementsByTagName("sound"))) {
    if (sound.hasAttribute("tempo")) {
      tempoEvents += 1;
      tempoOwners.add(id);
    }
    if (sound.hasAttribute("dynamics")) dynamicEvents += 1;
  }
  slurEvents += part.getElementsByTagName("slur").length;

  assert(min >= specification.range[0], specification.name + " descends to MIDI " + min);
  assert(max <= specification.range[1], specification.name + " rises to MIDI " + max);
  report.push({
    part: specification.name,
    program,
    pan,
    volume,
    transpose,
    range: min + "-" + max,
    notes: noteCount,
  });
}

assert(pans.size >= 5, "The ensemble does not have a useful stereo stage");
assert(tempoEvents === 4, "Expected 4 conductor tempo events, found " + tempoEvents);
assert(tempoOwners.size === 1 && tempoOwners.has("P1"), "Tempo events must belong only to the conductor part");
assert(dynamicEvents === 24, "Expected 24 explicit dynamic events, found " + dynamicEvents);
assert(slurEvents >= 40, "Expected phrasing slurs, found " + slurEvents);

console.table(report);
console.log("Tempo events:", tempoEvents, "| Dynamic events:", dynamicEvents, "| Slurs:", slurEvents);
if (failures.length) {
  console.error("\nAurora audit failed:");
  failures.forEach((failure) => console.error("- " + failure));
  process.exitCode = 1;
} else {
  console.log("\nAurora de Cristal passed structural, register, transposition and mix checks.");
}
