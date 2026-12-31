import type { AlphaTabApi } from "@coderline/alphatab";
import { family, type Kind } from "../components/instrumentFamily";
import type { PlayerTrack } from "../player/AlphaTabPlayerController";

export type TimelineNote = {
  id: number;
  trackIndex: number;
  staffIndex: number; // 0 = mano derecha / principal, 1 = mano izquierda en piano
  measure: number; // 1-based
  startTick: number;
  endTick: number;
  durationTicks: number;
  startMs: number;
  endMs: number;
  midi: number;
  writtenMidi: number;
  isTied: boolean;
  dynamic?: number;
  finger?: number;
  stroke?: number;
  legato?: boolean;
  stringRow: number | null; // 0 = 1ra cuerda (mas aguda), N-1 = cuerda mas grave
  fret: number | null;
  authoritative: boolean;
};

export type MeasureSummary = {
  measure: number; // 1-based
  startTick: number;
  endTick: number;
  startMs: number;
  endMs: number;
  tempo: number;
  numerator: number;
  denominator: number;
};

export type TrackTimeline = {
  trackIndex: number;
  kind: Kind;
  strings: number[]; // MIDI de cuerdas al aire de aguda (indice 0) a grave
  fretted: boolean;
  capo?: number;
  notes: TimelineNote[];
  measures: MeasureSummary[];
  pedals?: { tick: number; down: boolean }[];
};

/** Describe only the provenance of available positions, not their musical quality. */
export function fingeringProvenance(timeline?: TrackTimeline): "source" | "mixed" | "suggested" | null {
  if (!timeline?.strings.length) return null;
  const positions = timeline.notes.filter((note) => note.stringRow !== null && note.fret !== null);
  if (!positions.length) return null;
  const fromScore = positions.filter((note) => note.authoritative).length;
  if (!fromScore) return "suggested";
  if (fromScore !== positions.length || positions.length !== timeline.notes.length) return "mixed";
  return "source";
}

export type PreciseClockState = {
  tick: number;
  positionMs: number;
  durationMs: number;
  endTick: number;
  tempo: number;
  playbackSpeed: number;
  transposeSemitones: number;
  isPlaying: boolean;
  perfTimestamp: number;
  seekGeneration: number;
};

const DEFAULT_STRINGS: Partial<Record<Kind, number[]>> = {
  guitar: [64, 59, 55, 50, 45, 40],
  electricGuitar: [64, 59, 55, 50, 45, 40],
  electricBass: [43, 38, 33, 28],
  bass: [43, 38, 33, 28],
  violin: [76, 69, 62, 55],
  viola: [69, 62, 55, 48],
  cello: [57, 50, 43, 36],
};

type CandidatePos = {
  stringRow: number;
  fret: number;
  authoritative: boolean;
};

function enumeratePositions(
  midi: number,
  strings: number[],
  maxFret: number,
  preferredRow: number | null,
  preferredFret: number | null,
  minFret = 0,
): CandidatePos[] {
  if (
    preferredRow !== null &&
    preferredFret !== null &&
    preferredRow >= 0 &&
    preferredRow < strings.length &&
    preferredFret >= minFret
  ) {
    return [{ stringRow: preferredRow, fret: preferredFret, authoritative: true }];
  }

  const out: CandidatePos[] = [];
  for (let row = 0; row < strings.length; row += 1) {
    const fret = midi - strings[row];
    if (fret >= minFret && fret <= maxFret) {
      out.push({ stringRow: row, fret, authoritative: false });
    }
  }
  return out;
}

/**
 * Resuelve digitaciones idiomaticas por frase completa mediante programacion dinamica
 * (Viterbi ligero): minimiza saltos de mano y cambios innecesarios de cuerda,
 * respeta posiciones autoritativas del MusicXML y evita colisiones de cuerda en acordes.
 */
function solveIdiomaticPositions(
  rawNotes: TimelineNote[],
  strings: number[],
  fretted: boolean,
  minFret = 0,
) {
  if (!strings.length || !rawNotes.length) return;
  const maxFret = fretted ? 19 : 14;

  // Agrupar notas por instante de ataque (startTick)
  const groups: TimelineNote[][] = [];
  for (const note of rawNotes) {
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup[0].startTick === note.startTick) {
      lastGroup.push(note);
    } else {
      groups.push([note]);
    }
  }

  // Para acordes (2+ notas simultaneas), asignar sin repetir cuerda; para notas simples, Viterbi
  type GroupAssignment = {
    positions: Array<CandidatePos | null>;
    anchorFret: number;
    anchorRow: number;
  };

  const candidatesByGroup: GroupAssignment[][] = groups.map((group) => {
    if (group.length === 1) {
      const n = group[0];
      const opts = enumeratePositions(n.midi, strings, maxFret, n.stringRow, n.fret, minFret);
      if (!opts.length) {
        return [{ positions: [null], anchorFret: minFret, anchorRow: 0 }];
      }
      return opts.map((opt) => ({
        positions: [opt],
        anchorFret: opt.fret,
        anchorRow: opt.stringRow,
      }));
    }

    // Acorde polifonico: ordenar de aguda a grave y buscar combinaciones sin colision de cuerda
    const perNote = group.map((n) =>
      enumeratePositions(n.midi, strings, maxFret, n.stringRow, n.fret, minFret),
    );
    const results: GroupAssignment[] = [];
    const usedRows = new Set<number>();
    const current: Array<CandidatePos | null> = new Array(group.length).fill(null);

    const backtrack = (idx: number) => {
      if (results.length >= 12) return;
      if (idx === group.length) {
        const frettedPos = current.filter((c): c is CandidatePos => c !== null && c.fret > minFret);
        if (frettedPos.length > 1) {
          const minF = Math.min(...frettedPos.map((c) => c.fret));
          const maxF = Math.max(...frettedPos.map((c) => c.fret));
          if (maxF - minF > (fretted ? 5 : 4)) return; // estiramiento fisicamente incomodo
        }
        const valid = current.filter((c): c is CandidatePos => c !== null);
        const avgFret = valid.length
          ? valid.reduce((acc, c) => acc + c.fret, 0) / valid.length
          : 0;
        const avgRow = valid.length
          ? valid.reduce((acc, c) => acc + c.stringRow, 0) / valid.length
          : 0;
        results.push({
          positions: [...current],
          anchorFret: avgFret,
          anchorRow: avgRow,
        });
        return;
      }

      const opts = perNote[idx];
      if (!opts.length) {
        current[idx] = null;
        backtrack(idx + 1);
        return;
      }
      for (const opt of opts) {
        if (usedRows.has(opt.stringRow)) continue;
        usedRows.add(opt.stringRow);
        current[idx] = opt;
        backtrack(idx + 1);
        usedRows.delete(opt.stringRow);
      }
    };

    if (group.length <= strings.length) backtrack(0);

    if (!results.length) {
      // Fallback seguro sin repetir cuerda
      const used = new Set<number>();
      const fallback = perNote.map((opts) => {
        const pick = opts.find((o) => !used.has(o.stringRow)) ?? null;
        if (pick) used.add(pick.stringRow);
        return pick;
      });
      return [{ positions: fallback, anchorFret: 1, anchorRow: 1 }];
    }
    return results;
  });

  // Programacion dinamica Viterbi a lo largo de todos los ataques
  const costs: number[][] = [];
  const backpointers: number[][] = [];

  for (let t = 0; t < candidatesByGroup.length; t += 1) {
    const states = candidatesByGroup[t];
    const rowCosts = new Array<number>(states.length).fill(Infinity);
    const rowPtrs = new Array<number>(states.length).fill(0);

    for (let s = 0; s < states.length; s += 1) {
      const st = states[s];
      // Costo local: preferir posiciones bajas / 1ra posicion en arcos y cuerdas al aire limpias
      const localCost = st.positions.reduce((sum, pos) => {
        if (!pos) return sum + 8;
        if (pos.authoritative) return sum;
        const relFret = pos.fret - minFret;
        const highPenalty = fretted ? relFret * 0.28 : relFret > 4 ? 2.4 + relFret * 0.45 : relFret * 0.18;
        const openBonus = relFret === 0 ? -0.15 : 0;
        return sum + highPenalty + openBonus;
      }, 0);

      if (t === 0) {
        rowCosts[s] = localCost;
        rowPtrs[s] = 0;
      } else {
        const prevStates = candidatesByGroup[t - 1];
        let bestPrevCost = Infinity;
        let bestPrevIdx = 0;
        for (let p = 0; p < prevStates.length; p += 1) {
          const prev = prevStates[p];
          const fretJump =
            st.anchorFret === minFret || prev.anchorFret === minFret
              ? 0.25
              : Math.abs(st.anchorFret - prev.anchorFret);
          const stringJump = Math.abs(st.anchorRow - prev.anchorRow);
          const transitionCost = fretJump * (fretted ? 1.8 : 2.5) + stringJump * 1.15;
          const candidateTotal = costs[t - 1][p] + transitionCost + localCost;
          if (candidateTotal < bestPrevCost) {
            bestPrevCost = candidateTotal;
            bestPrevIdx = p;
          }
        }
        rowCosts[s] = bestPrevCost;
        rowPtrs[s] = bestPrevIdx;
      }
    }

    costs.push(rowCosts);
    backpointers.push(rowPtrs);
  }

  // Reconstruir ruta optima hacia atras
  let bestState = 0;
  const lastCosts = costs[costs.length - 1];
  for (let i = 1; i < lastCosts.length; i += 1) {
    if (lastCosts[i] < lastCosts[bestState]) bestState = i;
  }

  const chosenIndices = new Array<number>(groups.length);
  for (let t = groups.length - 1; t >= 0; t -= 1) {
    chosenIndices[t] = bestState;
    bestState = backpointers[t][bestState];
  }

  for (let t = 0; t < groups.length; t += 1) {
    const group = groups[t];
    const assignment = candidatesByGroup[t][chosenIndices[t]];
    for (let i = 0; i < group.length; i += 1) {
      const pos = assignment.positions[i];
      if (pos) {
        group[i].stringRow = pos.stringRow;
        group[i].fret = pos.fret;
        group[i].authoritative = pos.authoritative;
      }
    }
  }
}

function solveWithCapo(
  notes: TimelineNote[],
  strings: number[],
  fretted: boolean,
  capo: number,
) {
  if (!strings.length || !notes.length) return;
  if (!capo || !fretted) {
    solveIdiomaticPositions(notes, strings, fretted, 0);
    return;
  }
  const hasAuthoritative = notes.some((n) => n.authoritative);
  const lowestCapoMidi = Math.min(...strings) + capo;
  const minMidi = Math.min(...notes.map((n) => n.midi));
  // Scores written in transposed capo shapes (e.g. open E2=40 with Capo 3)
  // sit below the capo's lowest physical pitch: solve relative to nut, then shift visually.
  if (!hasAuthoritative && minMidi < lowestCapoMidi) {
    solveIdiomaticPositions(notes, strings, fretted, 0);
    for (const note of notes) {
      if (note.fret !== null) note.fret = Math.min(19, note.fret + capo);
    }
    return;
  }
  solveIdiomaticPositions(notes, strings, fretted, capo);
}

// Keep original pitches for audio and notation. Solve positions once per
// change of tuning or transposition, never in the animation loop.
export function practiceTimeline(source: TrackTimeline, track: PlayerTrack, transpose: number): TrackTimeline {
  const kind = family(track);
  const targetCapo =
    kind === "guitar" || kind === "electricGuitar"
      ? Math.max(0, Math.min(12, Math.round(track.capo ?? 0)))
      : 0;
  if (
    !track.practiceInstrument &&
    (source.capo ?? 0) === targetCapo &&
    (!transpose || !source.strings.length)
  ) {
    return source;
  }
  if (kind === "drums") return source;
  const strings = track.practiceInstrument ? DEFAULT_STRINGS[kind] ?? [] : source.strings;
  const fretted =
    kind === "guitar" || kind === "electricGuitar" || kind === "electricBass" || kind === "bass";
  const notes = source.notes.map(n => ({
    ...n, midi: n.midi + transpose,
    finger: track.practiceInstrument || transpose || (source.capo ?? 0) !== targetCapo ? undefined : n.finger,
    writtenMidi: track.practiceInstrument ? n.midi + (kind === "clarinet" ? 2 : 0) : n.writtenMidi,
    stringRow: null, fret: null, authoritative: false,
  }));
  solveWithCapo(notes, strings, fretted, targetCapo);
  for (const note of notes) note.midi -= transpose;
  return { ...source, kind, strings, fretted, capo: targetCapo, notes };
}

export function isActiveNote(n: TimelineNote, tick: number) {
  return n.startTick <= tick && tick < n.endTick;
}

// All notes at the exact next attack form one cue, including repeated pitches.
export function nextAttack(notes: TimelineNote[], tick: number) {
  const start = notes.find(n => n.startTick > tick)?.startTick;
  return start === undefined ? [] : notes.filter(n => n.startTick === start);
}

export function compileScoreTimelines(
  score: NonNullable<AlphaTabApi["score"]>,
  tracksMeta: PlayerTrack[],
  temposByBar: number[],
): TrackTimeline[] {
  // Mapa de tiempo acumulado en milisegundos al inicio de cada MasterBar
  const measures: MeasureSummary[] = [];
  const barStartMs: number[] = [];
  let accMs = 0;

  for (let b = 0; b < score.masterBars.length; b += 1) {
    const mb = score.masterBars[b];
    const startTick = mb.start;
    const durationTicks = mb.calculateDuration();
    const endTick = startTick + durationTicks;
    const tempo = Math.max(20, temposByBar[b] ?? score.tempo ?? 120);
    // 1 quarter note = 960 ticks en AlphaTab
    const barMs = (durationTicks / 960) * (60000 / tempo);

    barStartMs.push(accMs);
    measures.push({
      measure: b + 1,
      startTick,
      endTick,
      startMs: accMs,
      endMs: accMs + barMs,
      tempo,
      numerator: mb.timeSignatureNumerator,
      denominator: mb.timeSignatureDenominator,
    });
    accMs += barMs;
  }

  const tickToMs = (tick: number, hintBarIndex: number): number => {
    let idx = Math.max(0, Math.min(hintBarIndex, measures.length - 1));
    while (idx < measures.length - 1 && tick >= measures[idx].endTick) idx += 1;
    while (idx > 0 && tick < measures[idx].startTick) idx -= 1;
    const m = measures[idx];
    if (!m) return 0;
    const tempo = Math.max(20, temposByBar[idx] ?? score.tempo ?? 120);
    const offsetTicks = Math.max(0, tick - m.startTick);
    return barStartMs[idx] + (offsetTicks / 960) * (60000 / tempo);
  };

  let nextId = 1;

  return score.tracks.map((track, trackIndex): TrackTimeline => {
    const meta = tracksMeta[trackIndex];
    const kind = meta ? family(meta) : "notes";
    const fretted =
      kind === "guitar" || kind === "electricGuitar" || kind === "electricBass" || kind === "bass";
    const defaultStrings = DEFAULT_STRINGS[kind] ?? [];
    const strings =
      fretted && meta?.tuning.length >= 4 && meta.tuning.length <= 8
        ? meta.tuning
        : defaultStrings;
    const capo =
      kind === "guitar" || kind === "electricGuitar"
        ? Math.max(0, Math.min(12, Math.round(meta?.capo ?? track.staves[0]?.capo ?? 0)))
        : 0;

    const rawNotes: TimelineNote[] = [];
    const pedals: NonNullable<TrackTimeline["pedals"]> = [];

    track.staves.forEach((staff, staffIndex) => {
      staff.bars.forEach((bar, barIndex) => {
        const measure = measures[barIndex];
        if (measure) for (const pedal of bar.sustainPedals ?? []) {
          pedals.push({
            tick: measure.startTick + pedal.ratioPosition * (measure.endTick - measure.startTick),
            down: pedal.pedalType !== 2,
          });
        }
        bar.voices.forEach((voice) => {
          voice.beats.forEach((beat) => {
            if (beat.isEmpty || beat.isRest) return;
            const startTick = beat.absolutePlaybackStart;
            const durationTicks = Math.max(60, beat.playbackDuration);
            const endTick = startTick + durationTicks;
            const startMs = tickToMs(startTick, barIndex);
            const endMs = tickToMs(endTick, barIndex);

            for (const note of beat.notes) {
              if (note.isPercussion) {
                const arts = track.percussionArticulations ?? [];
                const art = arts[note.percussionArticulation] ?? arts[note.realValue];
                const rawOut = art?.outputMidiNumber;
                let drumMidi = 38;
                if (typeof rawOut === "number" && Number.isInteger(rawOut) && rawOut >= 27 && rawOut <= 87) {
                  // MusicXML imports leave elementType empty and store 1-based <midi-unpitched> minus 1.
                  drumMidi = art?.elementType === "" ? rawOut + 1 : rawOut;
                } else if (Number.isInteger(note.realValue) && note.realValue >= 27 && note.realValue <= 87) {
                  drumMidi = note.realValue;
                } else {
                  const fallback = [36, 38, 42, 46, 48, 45, 43, 49];
                  drumMidi = fallback[Math.max(0, note.realValue) % fallback.length];
                }
                rawNotes.push({
                  id: nextId++,
                  trackIndex,
                  staffIndex,
                  measure: barIndex + 1,
                  startTick,
                  endTick: Math.max(endTick, startTick + 120),
                  durationTicks: Math.max(durationTicks, 120),
                  startMs,
                  endMs: Math.max(endMs, startMs + 140),
                  midi: drumMidi,
                  writtenMidi: drumMidi,
                  dynamic: note.dynamics,
                  isTied: false,
                  stringRow: null,
                  fret: null,
                  authoritative: true,
                });
                continue;
              }
              // Si es continuacion ligada, extendemos la nota anterior en vez de crear falso re-ataque
              if (note.isTieDestination) {
                for (let k = rawNotes.length - 1; k >= 0; k -= 1) {
                  const prev = rawNotes[k];
                  if (prev.midi === note.realValue && Math.abs(prev.endTick - startTick) <= 24) {
                    prev.endTick = Math.max(prev.endTick, endTick);
                    prev.endMs = Math.max(prev.endMs, endMs);
                    prev.durationTicks = prev.endTick - prev.startTick;
                    break;
                  }
                }
                continue;
              }

              const midi = note.realValue;
              if (!Number.isInteger(midi) || midi < 12 || midi > 115) continue;
              const writtenMidi = note.displayValueWithoutBend;
              let row = -1;
              let physicalFret: number | null = null;
              if (note.isStringed && strings.length) {
                const directRow = strings.indexOf(note.realValue - note.fret);
                if (directRow >= 0) {
                  row = directRow;
                  physicalFret = note.fret;
                } else if (capo > 0) {
                  const capoRow = strings.indexOf(note.realValue - note.fret - capo);
                  if (capoRow >= 0) {
                    row = capoRow;
                    physicalFret = note.fret + capo;
                  }
                }
              }

              rawNotes.push({
                id: nextId++,
                trackIndex,
                staffIndex,
                measure: barIndex + 1,
                startTick,
                endTick,
                durationTicks,
                startMs,
                endMs,
                midi,
                writtenMidi,
                dynamic: note.dynamics,
                finger: note.leftHandFinger,
                stroke: beat.pickStroke,
                legato: !note.isStaccato && (beat.isLegatoOrigin || note.isSlurOrigin),
                isTied: Boolean(note.isTieOrigin),
                stringRow: row >= 0 ? row : null,
                fret: row >= 0 ? physicalFret : null,
                authoritative: row >= 0,
              });
            }
          });
        });
      });
    });

    rawNotes.sort((a, b) => a.startTick - b.startTick || b.midi - a.midi);

    if (strings.length > 0) {
      solveWithCapo(rawNotes, strings, fretted, capo);
    }

    return {
      trackIndex,
      kind,
      strings,
      fretted,
      capo,
      notes: rawNotes,
      pedals: pedals.sort((a, b) => a.tick - b.tick),
      measures,
    };
  });
}

/**
 * Convierte un tick musical a milisegundos de partitura (a velocidad 1.0x) en O(log M).
 */
export function tickToScoreMs(
  timeline: TrackTimeline | undefined,
  tick: number,
  fallbackTempo = 120,
): number {
  const measures = timeline?.measures;
  if (!measures || measures.length === 0) {
    return (Math.max(0, tick) / 960) * (60000 / Math.max(20, fallbackTempo));
  }
  let lo = 0;
  let hi = measures.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (measures[mid].startTick <= tick) lo = mid;
    else hi = mid - 1;
  }
  const m = measures[lo];
  const tempo = Math.max(20, m.tempo || fallbackTempo);
  return m.startMs + (Math.max(0, tick - m.startTick) / 960) * (60000 / tempo);
}

/**
 * Busqueda rapida de todas las notas que intersectan la ventana en TICKS [nowTick - tailTicks, nowTick + lookaheadTicks].
 * Invariante a cambios de velocidad de reproduccion (0.5x - 1.5x).
 */
export function queryNotesInTickWindow(
  timeline: TrackTimeline | undefined,
  nowTick: number,
  lookaheadTicks: number,
  tailTicks = 240,
): TimelineNote[] {
  if (!timeline || !timeline.notes.length) return [];
  const notes = timeline.notes;
  const minEndTick = nowTick - tailTicks;
  const maxStartTick = nowTick + lookaheadTicks;

  // Busqueda binaria del primer indice cuyo startTick >= nowTick - 15360 (hasta 4 compases de 4/4 de cota segura)
  let lo = 0;
  let hi = notes.length - 1;
  const floorTick = nowTick - 15360;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (notes[mid].startTick < floorTick) lo = mid + 1;
    else hi = mid;
  }

  const result: TimelineNote[] = [];
  for (let i = lo; i < notes.length; i += 1) {
    const n = notes[i];
    if (n.startTick > maxStartTick) break;
    if (n.endTick >= minEndTick) {
      result.push(n);
    }
  }
  return result;
}

/**
 * Busqueda rapida de todas las notas que intersectan la ventana [startMs - tailMs, startMs + lookaheadMs].
 */
export function queryNotesInTimeWindow(
  timeline: TrackTimeline | undefined,
  nowMs: number,
  lookaheadMs: number,
  tailMs = 120,
): TimelineNote[] {
  if (!timeline || !timeline.notes.length) return [];
  const notes = timeline.notes;
  const minEnd = nowMs - tailMs;
  const maxStart = nowMs + lookaheadMs;

  // Busqueda binaria del primer indice cuyo startMs >= nowMs - 8000 (cota segura para notas largas)
  let lo = 0;
  let hi = notes.length - 1;
  const floorStart = nowMs - 8000;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (notes[mid].startMs < floorStart) lo = mid + 1;
    else hi = mid;
  }

  const result: TimelineNote[] = [];
  for (let i = lo; i < notes.length; i += 1) {
    const n = notes[i];
    if (n.startMs > maxStart) break;
    if (n.endMs >= minEnd) {
      result.push(n);
    }
  }
  return result;
}

/**
 * Devuelve la nota activa o la proxima entrada de una pista para satélites orbitales.
 */
export function queryTrackOrbitStatus(
  timeline: TrackTimeline | undefined,
  nowTick: number,
): { active: TimelineNote[]; upcoming: TimelineNote[] } {
  if (!timeline || !timeline.notes.length) {
    return { active: [], upcoming: [] };
  }
  const notes = timeline.notes;
  let lo = 0;
  let hi = notes.length - 1;
  const floorStart = nowTick - 15360;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (notes[mid].startTick < floorStart) lo = mid + 1;
    else hi = mid;
  }

  const active: TimelineNote[] = [];
  const upcoming: TimelineNote[] = [];
  for (let i = lo; i < notes.length; i += 1) {
    const n = notes[i];
    if (isActiveNote(n, nowTick)) {
      active.push(n);
    } else if (n.startTick > nowTick) {
      if (upcoming.length && n.startTick !== upcoming[0].startTick) break;
      upcoming.push(n);
    }
  }
  return { active, upcoming };
}
