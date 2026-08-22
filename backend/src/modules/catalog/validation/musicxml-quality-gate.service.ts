import { Injectable } from "@nestjs/common";
import type {
  Document as XmlDocument,
  Element as XmlElement,
  Node as XmlNode,
} from "@xmldom/xmldom";
import {
  CanonicalInstrumentProfile,
  identifyCanonicalInstrument,
} from "./instrument-registry";
import {
  MusicQualityIssue,
  MusicQualityPartReport,
  MusicQualityReport,
  MusicQualitySeverity,
} from "./music-quality.types";

type ScoreRoot = "score-partwise" | "score-timewise";

type PartDeclaration = {
  sourceId: string;
  name: string;
  instrument: string;
  instrumentSound: string | null;
  midiProgram: number | null;
  midiChannel: number | null;
  volume: number | null;
  pan: number | null;
  profile: CanonicalInstrumentProfile | null;
};

type PartAnalysis = PartDeclaration & {
  noteCount: number;
  measureCount: number;
  min: number | null;
  max: number | null;
  transpositionTotals: number[];
  writtenKeyFifths: number | null;
  keyMode: string | null;
  dynamicEvents: number;
  expressiveEvents: number;
};

type TempoEvent = { partId: string; partName: string; value: number };

class QualityIssueCollector {
  private static readonly maxStoredIssues = 250;
  readonly issues: MusicQualityIssue[] = [];
  readonly totals: Record<MusicQualitySeverity, number> = { error: 0, warning: 0, info: 0 };
  private readonly partTotals = new Map<string, Record<MusicQualitySeverity, number>>();

  add(issue: MusicQualityIssue) {
    this.totals[issue.severity] += 1;
    if (issue.partId) {
      const counts = this.partTotals.get(issue.partId) ?? { error: 0, warning: 0, info: 0 };
      counts[issue.severity] += 1;
      this.partTotals.set(issue.partId, counts);
    }
    if (this.issues.length < QualityIssueCollector.maxStoredIssues) this.issues.push(issue);
  }

  countsFor(partId: string) {
    return this.partTotals.get(partId) ?? { error: 0, warning: 0, info: 0 };
  }

  get truncatedIssues() {
    return Math.max(0, this.totals.error + this.totals.warning + this.totals.info - this.issues.length);
  }
}

@Injectable()
export class MusicXmlQualityGateService {
  evaluate(document: XmlDocument, root: ScoreRoot): MusicQualityReport {
    const collector = new QualityIssueCollector();
    const rootElement = document.documentElement;
    if (!rootElement) throw new Error("MusicXML quality gate requires a document element.");
    const declarations = this.readDeclarations(document, collector);
    const tempoByMeasure = new Map<number, TempoEvent[]>();
    const analyses: PartAnalysis[] = [];
    let maxMeasures = 0;

    if (declarations.size > 128) {
      collector.add({
        code: "score.too-many-parts",
        severity: "error",
        message: "La partitura supera el limite de 128 partes reproducibles.",
        details: { parts: declarations.size },
      });
    }

    for (const declaration of declarations.values()) {
      const segments = this.partSegments(rootElement, root, declaration.sourceId);
      if (!segments.length) {
        collector.add({
          code: "part.body-missing",
          severity: "error",
          message: "La parte declarada no tiene compases en el cuerpo del MusicXML.",
          partId: declaration.sourceId,
          partName: declaration.name,
        });
        analyses.push(this.emptyAnalysis(declaration));
        continue;
      }
      maxMeasures = Math.max(maxMeasures, segments.length);
      analyses.push(this.analyzePart(declaration, segments, collector, tempoByMeasure));
    }

    this.validateChannels(analyses, collector);
    this.validateKeys(analyses, collector);
    this.validateTempo(tempoByMeasure, collector);
    this.validateMixAndExpression(analyses, collector);

    const noteCount = analyses.reduce((sum, part) => sum + part.noteCount, 0);
    const dynamicEvents = analyses.reduce((sum, part) => sum + part.dynamicEvents, 0);
    const tempoEvents = Array.from(tempoByMeasure.values())
      .reduce((sum, events) => sum + events.length, 0);
    const status = collector.totals.error > 0
      ? "blocked"
      : collector.totals.warning > 0
        ? "warning"
        : "valid";

    return {
      version: 1,
      contract: "musicxml-gm-quality-v1",
      status,
      summary: {
        errors: collector.totals.error,
        warnings: collector.totals.warning,
        infos: collector.totals.info,
        truncatedIssues: collector.truncatedIssues,
      },
      metrics: {
        parts: declarations.size,
        measures: maxMeasures,
        notes: noteCount,
        tempoEvents,
        dynamicEvents,
      },
      parts: analyses.map((part): MusicQualityPartReport => ({
        sourceId: part.sourceId,
        name: part.name,
        canonicalInstrumentId: part.profile?.id ?? null,
        canonicalInstrument: part.profile?.label ?? null,
        midiProgram: part.midiProgram,
        midiChannel: part.midiChannel,
        noteCount: part.noteCount,
        measureCount: part.measureCount,
        soundingRange: part.min === null || part.max === null
          ? null
          : { min: part.min, max: part.max },
        transpositionTotals: part.transpositionTotals,
        writtenKeyFifths: part.writtenKeyFifths,
        issueCounts: collector.countsFor(part.sourceId),
      })),
      issues: collector.issues,
    };
  }

  private readDeclarations(document: XmlDocument, collector: QualityIssueCollector) {
    const declarations = new Map<string, PartDeclaration>();
    const scoreParts = Array.from(document.getElementsByTagName("score-part"));

    for (const [index, scorePart] of scoreParts.entries()) {
      const sourceId = scorePart.getAttribute("id") || "P" + (index + 1);
      if (declarations.has(sourceId)) {
        collector.add({
          code: "part.duplicate-id",
          severity: "error",
          message: "El identificador de parte esta duplicado.",
          partId: sourceId,
        });
        continue;
      }
      const name = this.nodeText(scorePart, "part-name") || "Parte " + (index + 1);
      const scoreInstruments = Array.from(scorePart.getElementsByTagName("score-instrument"));
      const midiInstruments = Array.from(scorePart.getElementsByTagName("midi-instrument"));
      const scoreInstrument = scoreInstruments[0] ?? null;
      const midiInstrument = midiInstruments[0] ?? null;
      const instrument = scoreInstrument
        ? this.nodeText(scoreInstrument, "instrument-name") || name
        : name;
      const instrumentSound = scoreInstrument
        ? this.nodeText(scoreInstrument, "instrument-sound") || null
        : null;
      const midiProgram = midiInstrument
        ? this.integerText(this.nodeText(midiInstrument, "midi-program"))
        : null;
      const midiChannel = midiInstrument
        ? this.integerText(this.nodeText(midiInstrument, "midi-channel"))
        : null;
      const volume = midiInstrument
        ? this.numberText(this.nodeText(midiInstrument, "volume"))
        : null;
      const pan = midiInstrument
        ? this.numberText(this.nodeText(midiInstrument, "pan"))
        : null;
      const profile = identifyCanonicalInstrument(name, instrument, instrumentSound);

      if (scoreInstruments.length > 1 || midiInstruments.length > 1) {
        collector.add({
          code: "instrument.multiple-presets",
          severity: "warning",
          message: "La parte usa varios instrumentos o presets; se valido el preset principal.",
          partId: sourceId,
          partName: name,
          details: { scoreInstruments: scoreInstruments.length, midiInstruments: midiInstruments.length },
        });
      }
      if (!profile) {
        collector.add({
          code: "instrument.unknown",
          severity: "warning",
          message: "El instrumento no coincide con el registro canonico; requiere revision editorial.",
          partId: sourceId,
          partName: name,
          details: { instrument, instrumentSound },
        });
      }
      if (midiProgram === null && !profile?.percussion) {
        collector.add({
          code: "instrument.program-missing",
          severity: profile ? "error" : "warning",
          message: "Falta el programa General MIDI que determina el timbre de la parte.",
          partId: sourceId,
          partName: name,
        });
      } else if (midiProgram !== null && (midiProgram < 1 || midiProgram > 128)) {
        collector.add({
          code: "instrument.program-invalid",
          severity: "error",
          message: "El programa MIDI debe estar entre 1 y 128.",
          partId: sourceId,
          partName: name,
          details: { midiProgram },
        });
      } else if (profile && !profile.percussion && midiProgram !== null) {
        if (!profile.compatiblePrograms.includes(midiProgram)) {
          collector.add({
            code: "instrument.program-mismatch",
            severity: "error",
            message: "El programa MIDI no corresponde al instrumento declarado.",
            partId: sourceId,
            partName: name,
            details: { midiProgram, expectedInstrument: profile.label },
          });
        } else if (!profile.preferredPrograms.includes(midiProgram)) {
          collector.add({
            code: "instrument.program-nonpreferred",
            severity: "warning",
            message: "El preset es compatible, pero no es el timbre principal recomendado.",
            partId: sourceId,
            partName: name,
            details: { midiProgram, expectedInstrument: profile.label },
          });
        }
      }
      if (midiChannel === null) {
        collector.add({
          code: "instrument.channel-missing",
          severity: "warning",
          message: "Falta el canal MIDI; el reproductor tendra que asignarlo.",
          partId: sourceId,
          partName: name,
        });
      } else if (midiChannel < 1 || midiChannel > 16) {
        collector.add({
          code: "instrument.channel-invalid",
          severity: "error",
          message: "El canal MIDI debe estar entre 1 y 16.",
          partId: sourceId,
          partName: name,
          details: { midiChannel },
        });
      } else if (profile?.percussion && midiChannel !== 10) {
        collector.add({
          code: "instrument.percussion-channel",
          severity: "error",
          message: "La percusion General MIDI debe usar el canal 10.",
          partId: sourceId,
          partName: name,
          details: { midiChannel },
        });
      } else if (!profile?.percussion && midiChannel === 10) {
        collector.add({
          code: "instrument.pitched-on-percussion-channel",
          severity: "error",
          message: "Un instrumento afinado no puede usar el canal de percusion General MIDI.",
          partId: sourceId,
          partName: name,
        });
      }
      if (volume !== null && (volume < 0 || volume > 100)) {
        collector.add({
          code: "mix.volume-invalid",
          severity: "error",
          message: "El volumen MIDI debe estar entre 0 y 100.",
          partId: sourceId,
          partName: name,
          details: { volume },
        });
      }
      if (pan !== null && (pan < -90 || pan > 90)) {
        collector.add({
          code: "mix.pan-invalid",
          severity: "error",
          message: "El panorama MusicXML debe estar entre -90 y 90.",
          partId: sourceId,
          partName: name,
          details: { pan },
        });
      }

      declarations.set(sourceId, {
        sourceId,
        name,
        instrument,
        instrumentSound,
        midiProgram,
        midiChannel,
        volume,
        pan,
        profile,
      });
    }

    if (!declarations.size) {
      collector.add({
        code: "score.parts-missing",
        severity: "error",
        message: "La partitura no declara partes reproducibles.",
      });
    }
    return declarations;
  }

  private analyzePart(
    declaration: PartDeclaration,
    segments: Array<{ node: XmlElement; number: number; implicit: boolean }>,
    collector: QualityIssueCollector,
    tempoByMeasure: Map<number, TempoEvent[]>,
  ): PartAnalysis {
    let divisions = 1;
    let beats = 4;
    let beatType = 4;
    let chromaticTranspose = 0;
    let octaveTranspose = 0;
    let divisionsDeclared = false;
    let timeDeclared = false;
    let noteCount = 0;
    let min: number | null = null;
    let max: number | null = null;
    let writtenKeyFifths: number | null = null;
    let keyMode: string | null = null;
    let dynamicEvents = 0;
    let expressiveEvents = 0;
    let outsideComfortable = 0;
    const outsidePlayable: Array<{ midi: number; measure: number }> = [];
    const largeLeaps: Array<{ semitones: number; measure: number }> = [];
    const transpositionTotals = new Set<number>();
    const previousPitchByVoice = new Map<string, number>();

    if (segments.length > 20000) {
      collector.add({
        code: "part.too-many-measures",
        severity: "error",
        message: "La parte supera el limite de 20.000 compases.",
        partId: declaration.sourceId,
        partName: declaration.name,
        details: { measures: segments.length },
      });
    }

    for (const [measureIndex, segment] of segments.entries()) {
      const attributes = this.directChildren(segment.node)
        .find((element) => this.elementName(element) === "attributes");
      if (attributes) {
        const divisionNode = attributes.getElementsByTagName("divisions").item(0);
        if (divisionNode) {
          const value = this.numberText(divisionNode.textContent);
          if (value === null || value <= 0) {
            collector.add({
              code: "rhythm.divisions-invalid",
              severity: "error",
              message: "La resolucion temporal de la parte no es valida.",
              partId: declaration.sourceId,
              partName: declaration.name,
              measure: segment.number,
            });
          } else {
            divisions = value;
            divisionsDeclared = true;
          }
        }
        const time = attributes.getElementsByTagName("time").item(0);
        if (time) {
          const nextBeats = this.integerText(this.nodeText(time, "beats"));
          const nextBeatType = this.integerText(this.nodeText(time, "beat-type"));
          if (!nextBeats || !nextBeatType || nextBeats <= 0 || nextBeatType <= 0) {
            collector.add({
              code: "rhythm.time-signature-invalid",
              severity: "error",
              message: "La indicacion de compas no es valida.",
              partId: declaration.sourceId,
              partName: declaration.name,
              measure: segment.number,
            });
          } else {
            beats = nextBeats;
            beatType = nextBeatType;
            timeDeclared = true;
          }
        }
        const transpose = attributes.getElementsByTagName("transpose").item(0);
        if (transpose) {
          chromaticTranspose = this.integerText(this.nodeText(transpose, "chromatic")) ?? 0;
          octaveTranspose = this.integerText(this.nodeText(transpose, "octave-change")) ?? 0;
        }
        const key = attributes.getElementsByTagName("key").item(0);
        if (key && writtenKeyFifths === null) {
          writtenKeyFifths = this.integerText(this.nodeText(key, "fifths"));
          keyMode = this.nodeText(key, "mode") || null;
          if (writtenKeyFifths !== null && (writtenKeyFifths < -7 || writtenKeyFifths > 7)) {
            collector.add({
              code: "pitch.key-signature-invalid",
              severity: "error",
              message: "La armadura debe estar entre siete bemoles y siete sostenidos.",
              partId: declaration.sourceId,
              partName: declaration.name,
              measure: segment.number,
              details: { fifths: writtenKeyFifths },
            });
          }
        }
      }

      const totalTranspose = chromaticTranspose + octaveTranspose * 12;
      transpositionTotals.add(totalTranspose);
      let cursor = 0;
      let furthest = 0;
      let rhythmicEvents = 0;

      for (const child of this.directChildren(segment.node)) {
        const name = this.elementName(child);
        if (name === "backup") {
          const duration = this.numberText(this.nodeText(child, "duration")) ?? 0;
          cursor -= duration;
          if (cursor < 0) {
            collector.add({
              code: "rhythm.backup-before-zero",
              severity: "error",
              message: "Una voz retrocede antes del inicio del compas.",
              partId: declaration.sourceId,
              partName: declaration.name,
              measure: segment.number,
            });
            cursor = 0;
          }
          continue;
        }
        if (name === "forward") {
          cursor += this.numberText(this.nodeText(child, "duration")) ?? 0;
          furthest = Math.max(furthest, cursor);
          rhythmicEvents += 1;
          continue;
        }
        if (name !== "note") continue;

        const isGrace = child.getElementsByTagName("grace").length > 0;
        const isChord = child.getElementsByTagName("chord").length > 0;
        const duration = this.numberText(this.nodeText(child, "duration"));
        if (!isGrace && (duration === null || duration <= 0)) {
          collector.add({
            code: "rhythm.note-duration-invalid",
            severity: "error",
            message: "Una nota o silencio no tiene duracion reproducible.",
            partId: declaration.sourceId,
            partName: declaration.name,
            measure: segment.number,
          });
        } else if (!isGrace && !isChord && duration !== null) {
          cursor += duration;
          furthest = Math.max(furthest, cursor);
          rhythmicEvents += 1;
        }

        const pitch = child.getElementsByTagName("pitch").item(0);
        if (!pitch) continue;
        const step = this.nodeText(pitch, "step").toUpperCase();
        const octave = this.integerText(this.nodeText(pitch, "octave"));
        const alter = this.integerText(this.nodeText(pitch, "alter")) ?? 0;
        const pitchClass = this.pitchClass(step);
        if (pitchClass === null || octave === null || alter < -2 || alter > 2) {
          collector.add({
            code: "pitch.invalid",
            severity: "error",
            message: "Una altura musical no puede convertirse a MIDI de forma segura.",
            partId: declaration.sourceId,
            partName: declaration.name,
            measure: segment.number,
          });
          continue;
        }

        const soundingMidi = (octave + 1) * 12 + pitchClass + alter + totalTranspose;
        if (soundingMidi < 0 || soundingMidi > 127) {
          collector.add({
            code: "pitch.midi-out-of-range",
            severity: "error",
            message: "Una nota queda fuera del rango MIDI despues de transponer.",
            partId: declaration.sourceId,
            partName: declaration.name,
            measure: segment.number,
            details: { soundingMidi },
          });
          continue;
        }
        noteCount += 1;
        min = min === null ? soundingMidi : Math.min(min, soundingMidi);
        max = max === null ? soundingMidi : Math.max(max, soundingMidi);

        const playable = declaration.profile?.playableRange;
        const comfortable = declaration.profile?.comfortableRange;
        if (playable && (soundingMidi < playable[0] || soundingMidi > playable[1])) {
          outsidePlayable.push({ midi: soundingMidi, measure: segment.number });
        } else if (comfortable && (soundingMidi < comfortable[0] || soundingMidi > comfortable[1])) {
          outsideComfortable += 1;
        }

        const voice = this.nodeText(child, "voice") || "1";
        const staff = this.nodeText(child, "staff") || "1";
        const voiceKey = staff + ":" + voice;
        const previousPitch = previousPitchByVoice.get(voiceKey);
        if (previousPitch !== undefined && Math.abs(soundingMidi - previousPitch) > 24) {
          largeLeaps.push({ semitones: Math.abs(soundingMidi - previousPitch), measure: segment.number });
        }
        previousPitchByVoice.set(voiceKey, soundingMidi);
      }

      for (const sound of Array.from(segment.node.getElementsByTagName("sound"))) {
        if (sound.hasAttribute("tempo")) {
          const tempo = this.numberText(sound.getAttribute("tempo"));
          if (tempo === null || tempo <= 0 || tempo > 400) {
            collector.add({
              code: "tempo.invalid",
              severity: "error",
              message: "El tempo debe estar entre 1 y 400 BPM.",
              partId: declaration.sourceId,
              partName: declaration.name,
              measure: segment.number,
              details: { tempo: tempo ?? 0 },
            });
          } else {
            const events = tempoByMeasure.get(measureIndex + 1) ?? [];
            events.push({ partId: declaration.sourceId, partName: declaration.name, value: tempo });
            tempoByMeasure.set(measureIndex + 1, events);
            if (tempo > 240) {
              collector.add({
                code: "tempo.extreme",
                severity: "warning",
                message: "El tempo supera 240 BPM y requiere revision musical.",
                partId: declaration.sourceId,
                partName: declaration.name,
                measure: segment.number,
                details: { tempo },
              });
            }
          }
        }
        if (sound.hasAttribute("dynamics")) {
          dynamicEvents += 1;
          const dynamics = this.numberText(sound.getAttribute("dynamics"));
          if (dynamics === null || dynamics < 0 || dynamics > 127) {
            collector.add({
              code: "dynamics.invalid",
              severity: "error",
              message: "La dinamica de reproduccion debe estar entre 0 y 127.",
              partId: declaration.sourceId,
              partName: declaration.name,
              measure: segment.number,
              details: { dynamics: dynamics ?? 0 },
            });
          }
        }
      }
      dynamicEvents += segment.node.getElementsByTagName("dynamics").length;
      expressiveEvents += segment.node.getElementsByTagName("slur").length;
      expressiveEvents += segment.node.getElementsByTagName("articulations").length;
      expressiveEvents += segment.node.getElementsByTagName("wedge").length;
      expressiveEvents += segment.node.getElementsByTagName("pedal").length;

      const expectedDuration = divisions * beats * 4 / beatType;
      const hasSenzaMisura = segment.node.getElementsByTagName("senza-misura").length > 0;
      if (!hasSenzaMisura && rhythmicEvents > 0 && Number.isFinite(expectedDuration)) {
        if (furthest > expectedDuration + 0.001) {
          collector.add({
            code: "rhythm.measure-overfull",
            severity: "error",
            message: "El compas contiene mas duracion que la indicada por su metrica.",
            partId: declaration.sourceId,
            partName: declaration.name,
            measure: segment.number,
            details: { actual: furthest, expected: expectedDuration },
          });
        } else if (furthest < expectedDuration - 0.001) {
          const boundaryMeasure = measureIndex === 0 || measureIndex === segments.length - 1;
          collector.add({
            code: boundaryMeasure || segment.implicit
              ? "rhythm.partial-boundary-measure"
              : "rhythm.measure-underfull",
            severity: boundaryMeasure || segment.implicit ? "info" : "error",
            message: boundaryMeasure || segment.implicit
              ? "Se detecto un compas parcial de entrada o cierre."
              : "El compas interno no completa la duracion indicada por su metrica.",
            partId: declaration.sourceId,
            partName: declaration.name,
            measure: segment.number,
            details: { actual: furthest, expected: expectedDuration },
          });
        }
      }
    }

    if (!divisionsDeclared) {
      collector.add({
        code: "rhythm.divisions-missing",
        severity: "warning",
        message: "No se declaro divisions; la duracion dependera del valor implicito del importador.",
        partId: declaration.sourceId,
        partName: declaration.name,
      });
    }
    if (!timeDeclared) {
      collector.add({
        code: "rhythm.time-signature-missing",
        severity: "warning",
        message: "No se encontro una indicacion de compas explicita.",
        partId: declaration.sourceId,
        partName: declaration.name,
      });
    }
    if (!noteCount && !declaration.profile?.percussion) {
      collector.add({
        code: "part.notes-missing",
        severity: "error",
        message: "La parte no contiene notas afinadas reproducibles.",
        partId: declaration.sourceId,
        partName: declaration.name,
      });
    }
    if (outsidePlayable.length) {
      const example = outsidePlayable[0];
      collector.add({
        code: "instrument.unplayable-range",
        severity: "error",
        message: "La parte contiene notas fuera del registro fisico del instrumento.",
        partId: declaration.sourceId,
        partName: declaration.name,
        measure: example.measure,
        details: {
          count: outsidePlayable.length,
          exampleMidi: example.midi,
          allowedMin: declaration.profile?.playableRange?.[0] ?? 0,
          allowedMax: declaration.profile?.playableRange?.[1] ?? 127,
        },
      });
    }
    if (outsideComfortable) {
      collector.add({
        code: "instrument.extended-range",
        severity: "info",
        message: "La parte usa el registro extendido; puede ser valida, pero conviene revisarla.",
        partId: declaration.sourceId,
        partName: declaration.name,
        details: { count: outsideComfortable },
      });
    }
    if (largeLeaps.length) {
      collector.add({
        code: "pitch.large-leap",
        severity: "warning",
        message: "Se detectaron saltos mayores de dos octavas dentro de una misma voz.",
        partId: declaration.sourceId,
        partName: declaration.name,
        measure: largeLeaps[0].measure,
        details: { count: largeLeaps.length, largest: Math.max(...largeLeaps.map((item) => item.semitones)) },
      });
    }

    const totals = Array.from(transpositionTotals).sort((left, right) => left - right);
    this.validateTransposition(declaration, totals, collector);
    return {
      ...declaration,
      noteCount,
      measureCount: segments.length,
      min,
      max,
      transpositionTotals: totals,
      writtenKeyFifths,
      keyMode,
      dynamicEvents,
      expressiveEvents,
    };
  }

  private validateTransposition(
    declaration: PartDeclaration,
    totals: number[],
    collector: QualityIssueCollector,
  ) {
    const profile = declaration.profile;
    if (!profile || profile.percussion) return;
    for (const total of totals) {
      if (!profile.transposition.acceptedTotals.includes(total)) {
        collector.add({
          code: "instrument.transposition-mismatch",
          severity: profile.transposition.required ? "error" : "warning",
          message: "La transposicion escrita no corresponde al instrumento declarado.",
          partId: declaration.sourceId,
          partName: declaration.name,
          details: { totalSemitones: total, expectedInstrument: profile.label },
        });
      } else if (!profile.transposition.preferredTotals.includes(total)) {
        collector.add({
          code: "instrument.transposition-nonpreferred",
          severity: "warning",
          message: "La transposicion es compatible, pero no sigue la convencion escrita recomendada.",
          partId: declaration.sourceId,
          partName: declaration.name,
          details: { totalSemitones: total, expectedInstrument: profile.label },
        });
      }
    }
  }

  private validateChannels(parts: PartAnalysis[], collector: QualityIssueCollector) {
    const channels = new Map<number, PartAnalysis[]>();
    for (const part of parts) {
      if (part.midiChannel === null || part.midiChannel < 1 || part.midiChannel > 16) continue;
      const entries = channels.get(part.midiChannel) ?? [];
      entries.push(part);
      channels.set(part.midiChannel, entries);
    }
    for (const [channel, entries] of channels) {
      if (entries.length < 2) continue;
      const programs = new Set(entries.map((entry) => entry.midiProgram).filter((value) => value !== null));
      collector.add({
        code: programs.size > 1 ? "instrument.channel-program-conflict" : "instrument.shared-channel",
        severity: programs.size > 1 ? "error" : "warning",
        message: programs.size > 1
          ? "Varias partes comparten canal MIDI con programas incompatibles."
          : "Varias partes comparten el mismo canal MIDI.",
        details: { channel, parts: entries.length, programs: programs.size },
      });
    }
  }

  private validateKeys(parts: PartAnalysis[], collector: QualityIssueCollector) {
    const referenceParts = parts.filter((part) =>
      part.writtenKeyFifths !== null && part.transpositionTotals.every((total) => total === 0),
    );
    if (!referenceParts.length) return;
    const frequencies = new Map<number, number>();
    for (const part of referenceParts) {
      const fifths = part.writtenKeyFifths!;
      frequencies.set(fifths, (frequencies.get(fifths) ?? 0) + 1);
    }
    const referenceFifths = Array.from(frequencies.entries())
      .sort((left, right) => right[1] - left[1])[0][0];
    const referenceMode = referenceParts.find((part) => part.writtenKeyFifths === referenceFifths)?.keyMode ?? null;

    for (const part of parts) {
      if (part.writtenKeyFifths === null || !part.transpositionTotals.length) continue;
      const total = part.transpositionTotals[0];
      const writtenInterval = this.modulo((part.writtenKeyFifths - referenceFifths) * 7, 12);
      const expectedWrittenInterval = this.modulo(-total, 12);
      if (writtenInterval !== expectedWrittenInterval) {
        collector.add({
          code: "pitch.transposed-key-mismatch",
          severity: total === 0 || part.profile?.transposition.required ? "error" : "warning",
          message: "La armadura escrita no coincide con la tonalidad de concierto y la transposicion declarada.",
          partId: part.sourceId,
          partName: part.name,
          details: {
            concertFifths: referenceFifths,
            writtenFifths: part.writtenKeyFifths,
            totalSemitones: total,
          },
        });
      }
      if (referenceMode && part.keyMode && referenceMode !== part.keyMode) {
        collector.add({
          code: "pitch.key-mode-conflict",
          severity: "error",
          message: "El modo tonal de la parte no coincide con el resto del ensamble.",
          partId: part.sourceId,
          partName: part.name,
          details: { referenceMode, partMode: part.keyMode },
        });
      }
    }
  }

  private validateTempo(
    tempoByMeasure: Map<number, TempoEvent[]>,
    collector: QualityIssueCollector,
  ) {
    if (!tempoByMeasure.size) {
      collector.add({
        code: "tempo.missing",
        severity: "warning",
        message: "La partitura no contiene un tempo de reproduccion explicito.",
      });
      return;
    }
    for (const [measure, events] of tempoByMeasure) {
      const values = new Set(events.map((event) => event.value));
      const owners = new Set(events.map((event) => event.partId));
      if (values.size > 1) {
        collector.add({
          code: "tempo.conflict",
          severity: "error",
          message: "Hay tempos incompatibles en el mismo compas.",
          measure,
          details: { values: values.size, events: events.length },
        });
      } else if (owners.size > 1) {
        collector.add({
          code: "tempo.duplicated-across-parts",
          severity: "warning",
          message: "El mismo tempo esta duplicado en varias partes; debe existir una sola pista conductora.",
          measure,
          details: { parts: owners.size },
        });
      }
    }
  }

  private validateMixAndExpression(parts: PartAnalysis[], collector: QualityIssueCollector) {
    const soundingParts = parts.filter((part) => part.noteCount > 0);
    if (soundingParts.length >= 3) {
      const pans = new Set(soundingParts.map((part) => part.pan ?? 0));
      if (pans.size === 1) {
        collector.add({
          code: "mix.collapsed-stage",
          severity: "warning",
          message: "Todas las partes estan en el mismo punto estereo; el ensamble puede sonar congestionado.",
          details: { parts: soundingParts.length, pan: soundingParts[0].pan ?? 0 },
        });
      }
      const declaredVolumes = soundingParts
        .map((part) => part.volume)
        .filter((volume): volume is number => volume !== null);
      if (declaredVolumes.length === soundingParts.length && declaredVolumes.every((volume) => volume >= 95)) {
        collector.add({
          code: "mix.hot-ensemble",
          severity: "warning",
          message: "Todas las partes tienen volumen casi maximo; aumenta el riesgo de una mezcla saturada.",
          details: { parts: soundingParts.length },
        });
      }
    }
    for (const part of soundingParts) {
      if (!part.dynamicEvents) {
        collector.add({
          code: "expression.dynamics-missing",
          severity: soundingParts.length > 1 ? "warning" : "info",
          message: "La parte no declara dinamicas; la reproduccion puede resultar plana.",
          partId: part.sourceId,
          partName: part.name,
        });
      }
      if (!part.expressiveEvents) {
        collector.add({
          code: "expression.phrasing-missing",
          severity: "info",
          message: "No se detectaron ligaduras, articulaciones, pedales ni reguladores expresivos.",
          partId: part.sourceId,
          partName: part.name,
        });
      }
    }
  }

  private partSegments(root: XmlElement, scoreRoot: ScoreRoot, sourceId: string) {
    if (scoreRoot === "score-partwise") {
      const part = this.directChildren(root)
        .find((element) => this.elementName(element) === "part" && element.getAttribute("id") === sourceId);
      if (!part) return [];
      return this.directChildren(part)
        .filter((element) => this.elementName(element) === "measure")
        .map((node, index) => ({
          node,
          number: this.integerText(node.getAttribute("number")) ?? index + 1,
          implicit: node.getAttribute("implicit") === "yes",
        }));
    }

    return this.directChildren(root)
      .filter((element) => this.elementName(element) === "measure")
      .map((measure, index) => {
        const node = this.directChildren(measure)
          .find((element) => this.elementName(element) === "part" && element.getAttribute("id") === sourceId);
        return node
          ? {
              node,
              number: this.integerText(measure.getAttribute("number")) ?? index + 1,
              implicit: measure.getAttribute("implicit") === "yes",
            }
          : null;
      })
      .filter((segment): segment is { node: XmlElement; number: number; implicit: boolean } => segment !== null);
  }

  private emptyAnalysis(declaration: PartDeclaration): PartAnalysis {
    return {
      ...declaration,
      noteCount: 0,
      measureCount: 0,
      min: null,
      max: null,
      transpositionTotals: [],
      writtenKeyFifths: null,
      keyMode: null,
      dynamicEvents: 0,
      expressiveEvents: 0,
    };
  }

  private directChildren(node: XmlNode) {
    const elements: XmlElement[] = [];
    for (let index = 0; index < node.childNodes.length; index += 1) {
      const child = node.childNodes.item(index);
      if (child?.nodeType === 1) elements.push(child as XmlElement);
    }
    return elements;
  }

  private elementName(element: XmlElement) {
    return element.localName || element.nodeName;
  }

  private nodeText(parent: XmlElement, tagName: string) {
    return parent.getElementsByTagName(tagName).item(0)?.textContent?.trim() ?? "";
  }

  private integerText(value: string | null | undefined) {
    if (!value?.trim()) return null;
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private numberText(value: string | null | undefined) {
    if (!value?.trim()) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private pitchClass(step: string) {
    const values: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    return values[step] ?? null;
  }

  private modulo(value: number, divisor: number) {
    return ((value % divisor) + divisor) % divisor;
  }
}
