import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const output = join(root, "..", "assets", "demo");
mkdirSync(output, { recursive: true });

const sections = new Map([
  [1, { label: "A - Amanecer", tempo: 78, dynamic: "mp", velocity: 62 }],
  [5, { label: "B - Impulso", tempo: 96, dynamic: "mf", velocity: 78 }],
  [9, { label: "C - Resonancia", tempo: 84, dynamic: "f", velocity: 92 }],
  [13, { label: "D - Coda", tempo: 68, dynamic: "p", velocity: 50 }],
]);

const n = (midi, duration, options = {}) => ({ midi, duration, ...options });
const r = (duration) => ({ rest: true, duration });

const harmony = [
  { chord: [62, 65, 69, 74], bass: [38, 45], violin: [62, 69], viola: [50, 53], cello: [38, 45] },
  { chord: [58, 62, 65, 70], bass: [34, 41], violin: [62, 70], viola: [50, 53], cello: [46, 41] },
  { chord: [55, 58, 62, 67], bass: [31, 38], violin: [58, 67], viola: [55, 50], cello: [43, 38] },
  { chord: [57, 61, 64, 67], bass: [33, 40], violin: [61, 64], viola: [49, 52], cello: [45, 40] },
  { chord: [62, 65, 69, 74], bass: [38, 45], violin: [62, 69], viola: [53, 57], cello: [38, 45] },
  { chord: [60, 64, 67, 72], bass: [36, 43], violin: [64, 67], viola: [52, 55], cello: [36, 43] },
  { chord: [58, 62, 65, 70], bass: [34, 41], violin: [62, 70], viola: [53, 58], cello: [46, 41] },
  { chord: [57, 61, 64, 67], bass: [33, 40], violin: [61, 69], viola: [52, 49], cello: [45, 40] },
  { chord: [55, 58, 62, 67], bass: [31, 38], violin: [67, 74], viola: [55, 58], cello: [43, 38] },
  { chord: [53, 57, 62, 65], bass: [41, 45], violin: [65, 69], viola: [53, 57], cello: [41, 45] },
  { chord: [58, 62, 65, 70], bass: [34, 41], violin: [70, 77], viola: [53, 58], cello: [46, 41] },
  { chord: [57, 61, 64, 67], bass: [33, 40], violin: [69, 76], viola: [52, 49], cello: [45, 40] },
  { chord: [62, 65, 69, 74], bass: [38, 45], violin: [62, 69], viola: [50, 53], cello: [38, 45] },
  { chord: [58, 62, 65, 70], bass: [34, 41], violin: [62, 70], viola: [53, 50], cello: [46, 41] },
  { chord: [57, 61, 64, 67], bass: [33, 40], violin: [61, 69], viola: [49, 52], cello: [45, 40] },
  { chord: [62, 65, 69, 74], bass: [38, 38], violin: [62, 62], viola: [50, 50], cello: [38, 38] },
];

const flute = [
  [r(4), n(69, 4), n(72, 4), n(77, 4)],
  [n(77, 8), n(74, 4), n(69, 4)],
  [n(67, 4), n(70, 4), n(74, 8)],
  [n(73, 4), n(71, 4), n(69, 8)],
  [n(74, 2), n(76, 2), n(77, 4), n(81, 4), n(77, 4)],
  [n(79, 2), n(77, 2), n(76, 4), n(74, 8)],
  [n(70, 2), n(74, 2), n(77, 4), n(81, 4), n(79, 4)],
  [n(76, 4), n(73, 4), n(71, 4), n(69, 4)],
  [n(70, 4), n(74, 4), n(79, 8)],
  [n(77, 4), n(76, 4), n(74, 8)],
  [n(70, 2), n(74, 2), n(77, 4), n(81, 8)],
  [n(79, 4), n(76, 4), n(73, 4), n(69, 4)],
  [n(74, 8), n(77, 4), n(81, 4)],
  [n(77, 4), n(74, 4), n(70, 8)],
  [n(73, 4), n(76, 4), n(79, 4), n(73, 4)],
  [n(74, 16, { tenuto: true })],
];

// Concert pitches. Written Bb clarinet notes are raised a major second, while
// MusicXML lowers them again during playback.
const clarinetConcert = [
  [n(65, 8), n(64, 4), n(62, 4)],
  [n(65, 8), n(62, 8)],
  [n(62, 4), n(67, 4), n(65, 4), n(62, 4)],
  [n(64, 8), n(61, 8)],
  [n(69, 8), n(65, 8)],
  [n(64, 4), n(67, 4), n(72, 8)],
  [n(65, 4), n(70, 4), n(74, 8)],
  [n(64, 4), n(61, 4), n(59, 4), n(57, 4)],
  [n(67, 8), n(70, 4), n(74, 4)],
  [n(69, 4), n(65, 4), n(62, 8)],
  [n(65, 4), n(70, 4), n(74, 4), n(77, 4)],
  [n(76, 4), n(73, 4), n(69, 8)],
  [n(69, 8), n(65, 8)],
  [n(65, 4), n(62, 4), n(58, 8)],
  [n(64, 4), n(61, 4), n(57, 8)],
  [n(62, 16, { tenuto: true })],
];

const sustainedPart = (key) => harmony.map((entry, index) => {
  if (index === 15) return [n(entry[key][0], 16, { tenuto: true })];
  if (key === "violin" && index >= 4 && index <= 7) {
    return [n(entry[key][0], 4), n(entry[key][1], 4), n(entry[key][0], 4), n(entry[key][1], 4)];
  }
  return entry[key].map((midi) => n(midi, 8, { tenuto: true }));
});

const pianoRight = harmony.map((entry, index) => {
  if (index === 15) return [n(62, 4), n(65, 4), n(69, 8, { tenuto: true })];
  const [a, b, c, d] = entry.chord;
  return [a, b, c, d, c, b, a, c].map((midi, noteIndex) =>
    n(midi, 2, { accent: index === 4 && noteIndex === 0 }),
  );
});
const pianoLeft = harmony.map((entry, index) =>
  index === 15 ? [n(entry.bass[0], 16, { tenuto: true })] : entry.bass.map((midi) => n(midi, 8)),
);

const parts = [
  { id: "P1", name: "Flauta", abbreviation: "Fl.", sound: "wind.flutes.flute", program: 74, channel: 1, volume: 75, pan: -38, clef: ["G", 2], measures: flute },
  { id: "P2", name: "Clarinete en Si bemol", abbreviation: "Cl. Sib", sound: "wind.reed.clarinet.bflat", program: 72, channel: 2, volume: 70, pan: -18, clef: ["G", 2], transpose: { diatonic: -1, chromatic: -2 }, writtenKeyFifths: 1, writtenPitchOffset: 2, measures: clarinetConcert },
  { id: "P3", name: "Violin", abbreviation: "Vln.", sound: "strings.violin", program: 41, channel: 3, volume: 72, pan: -6, clef: ["G", 2], measures: sustainedPart("violin") },
  { id: "P4", name: "Viola", abbreviation: "Vla.", sound: "strings.viola", program: 42, channel: 4, volume: 78, pan: 16, clef: ["C", 3], measures: sustainedPart("viola") },
  { id: "P5", name: "Violonchelo", abbreviation: "Vc.", sound: "strings.cello", program: 43, channel: 5, volume: 80, pan: 32, clef: ["F", 4], measures: sustainedPart("cello") },
  { id: "P6", name: "Piano", abbreviation: "Pno.", sound: "keyboard.piano.grand", program: 1, channel: 6, volume: 64, pan: 0, clef: ["G", 2], staves: 2, measures: pianoRight, bass: pianoLeft },
];

const pitchNames = [
  ["C", 0], ["C", 1], ["D", 0], ["D", 1], ["E", 0], ["F", 0],
  ["F", 1], ["G", 0], ["G", 1], ["A", 0], ["B", -1], ["B", 0],
];
const typeByDuration = new Map([[2, "eighth"], [4, "quarter"], [8, "half"], [16, "whole"]]);

function pitch(midi) {
  const [step, alter] = pitchNames[midi % 12];
  const octave = Math.floor(midi / 12) - 1;
  return "<pitch><step>" + step + "</step>" +
    (alter ? "<alter>" + alter + "</alter>" : "") +
    "<octave>" + octave + "</octave></pitch>";
}

function notation(event, noteIndex, noteCount) {
  const entries = [];
  const articulations = [];
  if (event.accent) articulations.push("<accent/>");
  if (event.tenuto) articulations.push("<tenuto/>");
  if (articulations.length) entries.push("<articulations>" + articulations.join("") + "</articulations>");
  if (noteCount > 1 && noteIndex === 0) entries.push("<slur type=\"start\" number=\"1\"/>");
  if (noteCount > 1 && noteIndex === noteCount - 1) entries.push("<slur type=\"stop\" number=\"1\"/>");
  return entries.length ? "<notations>" + entries.join("") + "</notations>" : "";
}

function note(event, options = {}) {
  const type = typeByDuration.get(event.duration);
  if (!type) throw new Error("Unsupported duration: " + event.duration);
  const staff = options.staff ? "<staff>" + options.staff + "</staff>" : "";
  const voice = "<voice>" + (options.voice ?? 1) + "</voice>";
  const body = event.rest ? "<rest/>" : pitch(event.midi + (options.pitchOffset ?? 0));
  const notations = event.rest ? "" : notation(event, options.noteIndex, options.noteCount);
  return "<note>" + body + "<duration>" + event.duration + "</duration>" + voice +
    "<type>" + type + "</type>" + staff + notations + "</note>";
}

function direction(part, measureNumber) {
  const section = sections.get(measureNumber);
  if (!section) return "";
  const conductor = part.id === "P1"
    ? "<direction placement=\"above\"><direction-type><rehearsal enclosure=\"rectangle\">" + section.label +
      "</rehearsal></direction-type><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>" +
      section.tempo + "</per-minute></metronome></direction-type><sound tempo=\"" + section.tempo + "\"/></direction>"
    : "";
  return conductor + "<direction placement=\"below\"><direction-type><dynamics><" + section.dynamic +
    "/></dynamics></direction-type><sound dynamics=\"" + section.velocity + "\"/></direction>";
}

function attributes(part, measureNumber) {
  if (measureNumber !== 1) return "";
  const transpose = part.transpose
    ? "<transpose><diatonic>" + part.transpose.diatonic + "</diatonic><chromatic>" + part.transpose.chromatic + "</chromatic></transpose>"
    : "";
  const key = "<key><fifths>" + (part.writtenKeyFifths ?? -1) + "</fifths><mode>minor</mode></key>";
  if (part.staves === 2) {
    return "<attributes><divisions>4</divisions>" + key + "<time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves><clef number=\"1\"><sign>G</sign><line>2</line></clef><clef number=\"2\"><sign>F</sign><line>4</line></clef>" + transpose + "</attributes>";
  }
  return "<attributes><divisions>4</divisions>" + key + "<time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>" + part.clef[0] + "</sign><line>" + part.clef[1] + "</line></clef>" + transpose + "</attributes>";
}

function renderEvents(events, options = {}) {
  const pitchedCount = events.filter((event) => !event.rest).length;
  let pitchedIndex = 0;
  return events.map((event) => {
    const xml = note(event, { ...options, noteIndex: event.rest ? -1 : pitchedIndex, noteCount: pitchedCount });
    if (!event.rest) pitchedIndex += 1;
    return xml;
  }).join("");
}

function measure(part, index) {
  const number = index + 1;
  const notes = renderEvents(part.measures[index], {
    staff: part.staves === 2 ? 1 : undefined,
    pitchOffset: part.writtenPitchOffset ?? 0,
  });
  const bass = part.staves === 2
    ? "<backup><duration>16</duration></backup>" + renderEvents(part.bass[index], { staff: 2, voice: 2 })
    : "";
  const ending = number === 16 ? "<barline location=\"right\"><bar-style>light-heavy</bar-style></barline>" : "";
  return "<measure number=\"" + number + "\">" + attributes(part, number) + direction(part, number) + notes + bass + ending + "</measure>";
}

function scorePart(part) {
  return "<score-part id=\"" + part.id + "\"><part-name>" + part.name + "</part-name><part-abbreviation>" +
    part.abbreviation + "</part-abbreviation><score-instrument id=\"" + part.id + "-I1\"><instrument-name>" +
    part.name + "</instrument-name><instrument-sound>" + part.sound + "</instrument-sound></score-instrument>" +
    "<midi-instrument id=\"" + part.id + "-I1\"><midi-channel>" + part.channel + "</midi-channel><midi-program>" +
    part.program + "</midi-program><volume>" + part.volume + "</volume><pan>" + part.pan + "</pan></midi-instrument></score-part>";
}

function assertDurations() {
  for (const part of parts) {
    for (const [index, events] of part.measures.entries()) {
      const duration = events.reduce((sum, event) => sum + event.duration, 0);
      if (duration !== 16) throw new Error(part.name + " measure " + (index + 1) + " has duration " + duration);
      if (part.bass) {
        const bassDuration = part.bass[index].reduce((sum, event) => sum + event.duration, 0);
        if (bassDuration !== 16) throw new Error(part.name + " bass measure " + (index + 1) + " has duration " + bassDuration);
      }
    }
  }
}

function generate(measureLimit) {
  const selected = parts.map((part) => ({
    ...part,
    measures: part.measures.slice(0, measureLimit),
    bass: part.bass?.slice(0, measureLimit),
  }));
  const partList = "<part-list><part-group number=\"1\" type=\"start\"><group-name>Ensamble de camara</group-name>" +
    "<group-abbreviation>Ens.</group-abbreviation><group-symbol>bracket</group-symbol><group-barline>yes</group-barline></part-group>" +
    selected.map(scorePart).join("") + "<part-group number=\"1\" type=\"stop\"/></part-list>";

  return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"no\"?>" +
    "<score-partwise version=\"4.0\"><work><work-title>Aurora de Cristal</work-title></work>" +
    "<movement-title>Suite para ensamble de camara</movement-title>" +
    "<identification><creator type=\"composer\">Contemporaneo</creator><creator type=\"arranger\">Equipo editorial Contemporaneo</creator>" +
    "<rights>Obra original para demostracion tecnica.</rights><encoding><software>Contemporaneo Ensemble Generator</software>" +
    "<encoding-date>2026-08-20</encoding-date></encoding></identification>" +
    "<defaults><scaling><millimeters>7</millimeters><tenths>40</tenths></scaling><page-layout><page-height>1683</page-height>" +
    "<page-width>1190</page-width></page-layout></defaults>" + partList +
    selected.map((part) => "<part id=\"" + part.id + "\">" + part.measures.map((_, index) => measure(part, index)).join("") + "</part>").join("") +
    "</score-partwise>\n";
}

assertDurations();
writeFileSync(join(output, "aurora-de-cristal.full.musicxml"), generate(16), "utf8");
writeFileSync(join(output, "aurora-de-cristal.preview.musicxml"), generate(4), "utf8");
console.log("Generated corrected Aurora de Cristal MusicXML assets.");
