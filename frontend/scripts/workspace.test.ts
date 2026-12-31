import { strict as assert } from "node:assert";
import { test } from "node:test";
import { family, keyboardTimbreLabel } from "../src/features/workspace/components/instrumentFamily";
import { drumPieceForMidi } from "../src/features/workspace/stage/drumStudy";
import type { PlayerTrack } from "../src/features/workspace/player/AlphaTabPlayerController";
import {
  fingeringProvenance,
  isActiveNote,
  nextAttack,
  practiceTimeline,
  queryNotesInTickWindow,
  queryTrackOrbitStatus,
  type TimelineNote,
  type TrackTimeline,
} from "../src/features/workspace/stage/scoreTimeline";
import { cuesForFrame, pianoRuns } from "../src/features/workspace/stage/studyCues";
import { capoPlacement, stringPoint } from "../src/features/workspace/stage/stringStudy";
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
  capo: 0,
  range: [55, 64],
  visible: true,
  muted: false,
  solo: false,
  volume: 1,
  supportsTablature: false,
  practiceInstrument: "guitar",
};

test("La guía distingue posiciones importadas y digitaciones sugeridas", () => {
  const suggested = practiceTimeline(source, guitar, 0);
  assert.equal(fingeringProvenance(suggested), "suggested");
  const scored = { ...suggested, notes: suggested.notes.map((n) => ({ ...n, authoritative: true })) };
  assert.equal(fingeringProvenance(scored), "source");
  assert.equal(fingeringProvenance({ ...scored, notes: [{ ...scored.notes[0], authoritative: false }, ...scored.notes.slice(1)] }), "mixed");
  assert.equal(fingeringProvenance(source), null);
});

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

test("El capotraste se posiciona detrás de la varilla del traste y mantiene dedos delante", () => {
  const acoustic = capoPlacement("guitar", 3, 2172, 724);
  assert(acoustic.barX > 599 && acoustic.barX < 676);
  assert(acoustic.y < acoustic.neckTop);
  assert(acoustic.y + acoustic.h >= acoustic.neckBot);
  const electric = capoPlacement("electricGuitar", 3, 2200, 735);
  assert(electric.barX > 561 && electric.barX < 628);
  assert(electric.y < electric.neckTop);

  // Guitarra con capo 3 en altura real (Eb3=51, G3=55, Bb3=58, Eb4=63): ningun dedo queda detras del capo
  const capoSource: TrackTimeline = {
    trackIndex: 0,
    kind: "guitar",
    strings: [64, 59, 55, 50, 45, 40],
    fretted: true,
    capo: 3,
    measures: [],
    notes: [note(1, 51, 0), note(2, 55, 480), note(3, 58, 960), note(4, 63, 1440)],
  };
  const capoTrack: PlayerTrack = {
    ...guitar,
    name: "Guitarra (Capo 3)",
    program: 25,
    capo: 3,
    practiceInstrument: null,
  };
  const shifted = practiceTimeline(capoSource, capoTrack, 1);
  assert.equal(shifted.capo, 3);
  for (const n of shifted.notes) {
    assert(n.fret !== null && n.fret >= 3, `expected fret >= 3, got ${n.fret}`);
  }
});

test("La interfaz distingue Piano de cola, Piano eléctrico (Rhodes) y Sintetizador", () => {
  const base: PlayerTrack = { ...guitar, practiceInstrument: null };
  assert.equal(keyboardTimbreLabel({ ...base, name: "Piano", program: 0 }), "Piano de cola");
  assert.equal(keyboardTimbreLabel({ ...base, name: "Piano Eléctrico (Rhodes)", program: 4 }), "Piano eléctrico (Rhodes)");
  assert.equal(keyboardTimbreLabel({ ...base, name: "Teclado eléctrico", program: 5 }), "Piano eléctrico");
  assert.equal(keyboardTimbreLabel({ ...base, name: "Synth Lead", program: 80 }), "Sintetizador");
  assert.equal(keyboardTimbreLabel({ ...base, name: "Guitarra", program: 24 }), null);
});

test("La batería mapea piezas GM y separa bajo eléctrico de contrabajo", () => {
  assert.equal(drumPieceForMidi(36), "kick");
  assert.equal(drumPieceForMidi(38), "snare");
  assert.equal(drumPieceForMidi(42), "hihatClosed");
  assert.equal(drumPieceForMidi(46), "hihatOpen");
  assert.equal(drumPieceForMidi(48), "tomHigh");
  assert.equal(drumPieceForMidi(45), "tomMid");
  assert.equal(drumPieceForMidi(43), "tomFloor");
  assert.equal(drumPieceForMidi(49), "crash");
  assert.equal(drumPieceForMidi(51), "ride");

  const base: PlayerTrack = { ...guitar, practiceInstrument: null };
  assert.equal(family({ ...base, name: "Batería acústica", program: 0, percussion: true }), "drums");
  assert.equal(family({ ...base, name: "Bajo eléctrico", program: 34 }), "electricBass");
  assert.equal(family({ ...base, name: "Bajo 808", program: 33 }), "electricBass");
  assert.equal(family({ ...base, name: "Contrabajo", program: 43 }), "bass");
  assert.equal(family({ ...base, name: "Strings", program: 32 }), "bass");
});

test("El bajo eléctrico alinea cejuela, trastes y puente en la foto calibrada", () => {
  const eb = practiceTimeline(source, { ...guitar, practiceInstrument: "electricBass", capo: 0 }, 0);
  const px = (fret: number) => stringPoint(eb, 0, fret, 2200, 687).x;
  assert.equal(eb.kind, "electricBass");
  assert.equal(eb.strings.length, 4);
  assert.equal(px(0), 437);
  assert.equal(px(1), 483.5);
  assert.equal(px(12), 1207.5);
  assert.equal(px(Infinity), 2052);
});

test("El capo manual sobre una pista adaptada a guitarra mantiene trastes >= capo", () => {
  const violinSource: TrackTimeline = {
    trackIndex: 0,
    kind: "violin",
    strings: [76, 69, 62, 55],
    fretted: false,
    measures: [],
    notes: [note(1, 55, 0), note(2, 60, 480), note(3, 64, 960)],
  };
  const manualCapo = practiceTimeline(
    violinSource,
    { ...guitar, name: "Violín", program: 40, practiceInstrument: "guitar", capo: 4 },
    0,
  );
  assert.equal(manualCapo.kind, "guitar");
  assert.equal(manualCapo.capo, 4);
  for (const n of manualCapo.notes) {
    assert(n.fret !== null && n.fret >= 4, `expected fret >= 4, got ${n.fret}`);
  }
});
