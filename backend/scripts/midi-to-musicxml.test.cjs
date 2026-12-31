const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('d:/efe/Escritorio/PROGRAMACION/PERSONAL/ChrisMusic/frontend/node_modules/typescript');
const alphaTab = require('d:/efe/Escritorio/PROGRAMACION/PERSONAL/ChrisMusic/frontend/node_modules/@coderline/alphatab');

require.extensions['.ts'] = (module, filename) => {
  const compiled = ts.transpile(
    fs.readFileSync(filename, 'utf8'),
    { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    filename,
  );
  module._compile(compiled, filename);
};
const { isStandardMidi, midiToMusicXml } = require('../../frontend/src/features/workspace/player/midiToMusicXml.ts');

function buildSmfType1() {
  const track = (events) => {
    const len = events.length;
    return [
      0x4d, 0x54, 0x72, 0x6b,
      (len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff,
      ...events,
    ];
  };
  // Meta tempo 112 BPM = 535714 us/quarter = 0x082CA2, time sig 4/4
  const metaTrack = track([
    0x00, 0xff, 0x51, 0x03, 0x08, 0x2c, 0xa2,
    0x00, 0xff, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08,
    0x00, 0xff, 0x2f, 0x00,
  ]);
  // Track 1: Piano (channel 0, prog 0): C4+E4+G4 quarter chord then D5 quarter
  const pianoTrack = track([
    0x00, 0xc0, 0x00,
    0x00, 0x90, 60, 100,
    0x00, 0x90, 64, 96,
    0x00, 0x90, 67, 94,
    0x83, 0x60, 0x80, 60, 0,
    0x00, 0x80, 64, 0,
    0x00, 0x80, 67, 0,
    0x00, 0x90, 74, 100,
    0x83, 0x60, 0x80, 74, 0,
    0x00, 0xff, 0x2f, 0x00,
  ]);
  // Track 2: Drums (channel 9): kick (36), closed HH (42), snare (38)
  const drumTrack = track([
    0x00, 0x99, 36, 110,
    0x00, 0x99, 42, 80,
    0x83, 0x60, 0x89, 36, 0,
    0x00, 0x89, 42, 0,
    0x00, 0x99, 38, 105,
    0x83, 0x60, 0x89, 38, 0,
    0x00, 0xff, 0x2f, 0x00,
  ]);
  return new Uint8Array([
    0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, 3, 0x01, 0xe0, // format 1, 3 tracks, 480 ppq
    ...metaTrack,
    ...pianoTrack,
    ...drumTrack,
  ]);
}

test('midiToMusicXml convierte SMF Type 1 (piano + batería) a MusicXML 4.0 válido para AlphaTab', () => {
  const bytes = buildSmfType1();
  assert.equal(isStandardMidi(bytes), true);
  const res = midiToMusicXml(bytes, 'Prueba MIDI');
  assert.equal(res.parts, 2);
  assert.equal(res.measures, 1);
  assert.doesNotMatch(res.xml, /<!DOCTYPE|<!ENTITY/i);
  assert.match(res.xml, /<per-minute>112<\/per-minute>/);

  const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(
    new TextEncoder().encode(res.xml),
    new alphaTab.Settings(),
  );
  assert.equal(score.tracks.length, 2);
  assert.equal(score.tempo, 112);
  assert.equal(score.tracks[0].staves[0].isPercussion, false);
  assert.equal(score.tracks[1].staves[0].isPercussion, true);
  const chordNotes = score.tracks[0].staves[0].bars[0].voices[0].beats[0].notes.length;
  assert.equal(chordNotes, 3);
  const drumHits = score.tracks[1].staves[0].bars[0].voices[0].beats.filter((b) => !b.isRest).length;
  assert.ok(drumHits >= 2);
});
