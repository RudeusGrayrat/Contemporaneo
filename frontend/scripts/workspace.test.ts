import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { PlayerTrack } from "../src/features/workspace/player/AlphaTabPlayerController";
import {
  isActiveNote,
  nextAttack,
  practiceTimeline,
  queryNotesInTickWindow,
  queryTrackOrbitStatus,
  type TimelineNote,
  type TrackTimeline,
} from "../src/features/workspace/stage/scoreTimeline";
import { cuesForFrame, pianoRuns } from "../src/features/workspace/stage/studyCues";
import { stringPoint } from "../src/features/workspace/stage/stringStudy";
import { createVisualClock } from "../src/features/workspace/stage/visualClock";

function note(id: number, midi: number, tick: number): TimelineNote {
  return {
    id,
    midi,
    writtenMidi: midi,
    startTick: tick,
    endTick: tick + 480,
    durationTicks: 480,
    trackIndex: 0,
    staffIndex: 0,
    measure: 1,
    startMs: tick,
    endMs: tick + 480,
    isTied: false,
    stringRow: null,
    fret: null,
    authoritative: false,
  };
}

const source: TrackTimeline = {
  trackIndex: 0,
  kind: "piano",
  strings: [],
  fretted: false,
  measures: [],
  notes: [note(1, 64, 0), note(2, 64, 480), note(3, 62, 480), note(4, 55, 498)],
};
const guitar: PlayerTrack = {
  index: 0,
  name: "Piano",
  program: 0,
  instrument: "Piano",
  tuning: [],
  range: [55, 64],
  visible: true,
  muted: false,
  solo: false,
  volume: 1,
  supportsTablature: false,
  practiceInstrument: "guitar",
};

test("La marca siguiente se convierte en actual en el ataque exacto", () => {
  const timeline = practiceTimeline(source, guitar, 0);
  const notes = queryNotesInTickWindow(timeline, 479, 1920);
  const next = nextAttack(notes, 479);
  assert.deepEqual(
    next.map((n) => n.id),
    [2, 3],
  );
  assert.deepEqual(next, queryTrackOrbitStatus(timeline, 479).upcoming);
  assert.deepEqual(
    next,
    notes.filter((n) => isActiveNote(n, 480)),
  );
  assert.deepEqual(next, queryTrackOrbitStatus(timeline, 480).active);
  assert.equal(nextAttack(notes, 480)[0]?.id, 4);
  assert.equal(new Set(next.map((n) => n.stringRow)).size, 2);
});

test("La guitarra recalcula las posiciones al transponer y conserva la fuente", () => {
  for (const shift of [-2, 0, 3]) {
    const result = practiceTimeline(source, guitar, shift);
    assert.equal(result.strings.length, 6);
    for (const n of result.notes) {
      assert(n.stringRow !== null && n.fret !== null);
      assert.equal(result.strings[n.stringRow] + n.fret, n.midi + shift);
    }
  }
  assert(source.notes.every((n) => n.stringRow === null));
  assert.equal(practiceTimeline(source, { ...guitar, practiceInstrument: null }, 0), source);
  const low = practiceTimeline({ ...source, notes: [note(9, 35, 0)] }, guitar, 0);
  assert.equal(low.notes[0].stringRow, null);
});

test("La cuenta previa mantiene la primera nota pendiente hasta el inicio, a distintas velocidades", () => {
  for (const playbackSpeed of [0.5, 1, 1.5]) {
    const visual = createVisualClock();
    const state = {
      tick: -1,
      positionMs: 0,
      durationMs: 5000,
      endTick: 9600,
      tempo: 120,
      playbackSpeed,
      transposeSemitones: 0,
      isPlaying: false,
      perfTimestamp: 10,
      seekGeneration: 1,
    };
    assert.equal(visual.step(state, 10).tick, -1);
    assert.equal(visual.step(state, 1000).dirty, false);
    assert.equal(nextAttack(source.notes, -1)[0]?.id, 1);
    const playing = { ...state, tick: 0, isPlaying: true, perfTimestamp: 1010, seekGeneration: 2 };
    assert.equal(visual.step(playing, 1010).tick, 0);
    const tick = visual.step(playing, 1060).tick;
    assert(Math.abs(tick - 96 * playbackSpeed) < 0.001);
    assert.equal(visual.step({ ...playing, tick: 480, seekGeneration: 3 }, 1070).tick, 480);
  }
});

test("El reloj anticipa 800 ms reales y conserva todas las notas al llegar", () => {
  for (const speed of [0.5, 1, 1.5]) {
    const rate = (120 * speed * 960) / 60000;
    const timeline = { ...source, notes: [note(7, 64, 4000), note(8, 69, 4000)] };
    const cues = (tick: number) => cuesForFrame(timeline, tick, rate, false, true);
    assert.equal(cues(4000 - rate * 801).next.length, 0);
    assert.equal(cues(4000 - rate * 799).next.length, 2);
    assert.deepEqual(cues(3999).next, cues(4000).active);
    assert.equal(cues(4000).next.length, 0);
  }
});

test("La octava divide por dos la cuerda vibrante en cada instrumento sin trastes", () => {
  for (const kind of ["violin", "viola", "cello", "bass"] as const) {
    const timeline = { ...source, kind, strings: [76, 69, 62, 55] };
    for (let row = 0; row < 4; row++) {
      const point = (fret: number) => stringPoint(timeline, row, fret, 2172, 724);
      for (const axis of ["x", "y"] as const) {
        const midpoint = (point(0)[axis] + point(Infinity)[axis]) / 2;
        assert(Math.abs(point(12)[axis] - midpoint) < 1e-6);
      }
    }
  }
});

test("La guitarra coloca el dedo entre los trastes de la foto, incluida cuerda al aire", () => {
  const timeline = practiceTimeline(source, guitar, 0);
  const fraction = (fret: number) => stringPoint(timeline, 0, fret, 2172, 724).x;
  assert.equal(fraction(0), 426);
  assert.equal(fraction(1), 472);
  assert.equal(fraction(3), 637.5);
  assert.equal(fraction(Infinity), 1915);
});

test("La guitarra eléctrica alinea cejuela, trastes y selletas con la foto calibrada", () => {
  const electric = practiceTimeline(source, { ...guitar, practiceInstrument: "electricGuitar" }, 0);
  const px = (fret: number) => stringPoint(electric, 0, fret, 2200, 735).x;
  assert.equal(electric.kind, "electricGuitar");
  assert.equal(px(0), 412);
  assert.equal(px(1), 451.5);
  assert.equal(px(12), 1078.5);
  assert.equal(px(Infinity), 1852);
});

test("La guía de piano anticipa tres segundos o uno y medio según el nivel", () => {
  for (const rate of [0.5, 1, 2]) {
    for (const pro of [false, true]) {
      const limit = rate * (pro ? 1500 : 3000);
      const timeline = { ...source, notes: [note(1, 60, limit - 1), note(2, 64, limit + 1)] };
      assert.deepEqual(cuesForFrame(timeline, 0, rate, pro, true).notes.map(n => n.id), [1]);
    }
  }
});

test("Las cintas conservan ataques, acordes y silencios a distintas velocidades", () => {
  for (const rate of [0.5, 1, 2]) {
    const pulse = (id: number, midi: number, ms: number) => ({
      ...note(id, midi, ms * rate), endTick: (ms + 100) * rate, durationTicks: 100 * rate,
    });
    const notes = [pulse(1, 60, 0), pulse(2, 64, 0), pulse(3, 60, 100),
      pulse(4, 60, 230), pulse(5, 60, 400), { ...pulse(6, 60, 500), staffIndex: 1 }];
    const runs = pianoRuns(notes, rate);
    assert.deepEqual(runs.map(run => run.map(n => n.id)), [[1, 3, 4], [2], [5], [6]]);
    const frame = (ms: number) => cuesForFrame({ ...source, notes }, ms * rate, rate, false, true);
    assert.equal(frame(100).active[0].id, 3);
    assert.equal(frame(215).active.length, 0);
    assert.equal(frame(230).active[0].id, 4);
  }
});
