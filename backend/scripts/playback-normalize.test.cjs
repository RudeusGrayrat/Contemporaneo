const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const { DOMParser, XMLSerializer } = require('@xmldom/xmldom');

global.DOMParser = DOMParser;
global.XMLSerializer = XMLSerializer;
require.extensions['.ts'] = (module, filename) => {
  const compiled = ts.transpile(fs.readFileSync(filename, 'utf8'), { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, filename);
  module._compile(compiled, filename);
};
const { normalizeMusicXmlForPlayback } = require('../../frontend/src/features/workspace/player/normalizeMusicXml.ts');

const score = (details = '') => `<?xml version="1.0"?><score-partwise version="4.0"><part id="P1"><measure number="1"><attributes><staff-details>${details}</staff-details></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><notations><technical><string>1</string><fret>2</fret><fingering>1</fingering></technical></notations></note></measure></part></score-partwise>`;

test('normalización conserva la partitura original y descarta solo posiciones sin afinación', () => {
  const bytes = new TextEncoder().encode(score('<capo>3</capo>'));
  const original = new Uint8Array(bytes);
  const result = normalizeMusicXmlForPlayback(bytes);
  const xml = new TextDecoder().decode(result.bytes);
  assert.deepEqual(bytes, original);
  assert.deepEqual(result.partsWithoutTuning, [0]);
  assert.deepEqual(result.capoByPart, [3]);
  assert.match(xml, /<pitch><step>C<\/step><octave>4<\/octave><\/pitch>/);
  assert.match(xml, /<fingering>1<\/fingering>/);
  assert.doesNotMatch(xml, /<string>|<fret>/);
});

test('normalización no modifica un pentagrama con afinación declarada y extrae capo', () => {
  const bytes = new TextEncoder().encode(score('<staff-tuning line="1"><tuning-step>E</tuning-step><tuning-octave>4</tuning-octave></staff-tuning><capo>5</capo>'));
  const result = normalizeMusicXmlForPlayback(bytes);
  assert.equal(result.bytes, bytes);
  assert.deepEqual(result.partsWithoutTuning, []);
  assert.deepEqual(result.capoByPart, [5]);
});
