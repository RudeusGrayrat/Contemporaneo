/**
 * Zero-dependency Standard MIDI File (Type 0 & Type 1) to MusicXML 4.0 converter.
 * AlphaTab 1.8.4 does not include a built-in SMF importer, so converting .mid files
 * from Basic Pitch / Klang.io / DAWs in the browser lets them play and illuminate
 * immediately inside Contemporáneo's stage and score view.
 */

const NOTE_STEPS = [
  ["C", 0],
  ["C", 1],
  ["D", 0],
  ["D", 1],
  ["E", 0],
  ["F", 0],
  ["F", 1],
  ["G", 0],
  ["G", 1],
  ["A", 0],
  ["A", 1],
  ["B", 0],
] as const;

const DRUM_DISPLAY: Record<number, { step: string; octave: number; name: string }> = {
  35: { step: "F", octave: 4, name: "Bombo" },
  36: { step: "F", octave: 4, name: "Bombo" },
  37: { step: "C", octave: 5, name: "Rimshot" },
  38: { step: "C", octave: 5, name: "Caja" },
  39: { step: "C", octave: 5, name: "Palma" },
  40: { step: "C", octave: 5, name: "Caja eléctrica" },
  41: { step: "A", octave: 4, name: "Tom piso" },
  42: { step: "G", octave: 5, name: "Hi-Hat cerrado" },
  43: { step: "A", octave: 4, name: "Tom piso" },
  44: { step: "D", octave: 4, name: "Hi-Hat pedal" },
  45: { step: "D", octave: 5, name: "Tom medio" },
  46: { step: "G", octave: 5, name: "Hi-Hat abierto" },
  47: { step: "D", octave: 5, name: "Tom medio" },
  48: { step: "E", octave: 5, name: "Tom agudo" },
  49: { step: "A", octave: 5, name: "Crash" },
  50: { step: "E", octave: 5, name: "Tom agudo" },
  51: { step: "F", octave: 5, name: "Ride" },
  53: { step: "F", octave: 5, name: "Ride bell" },
  55: { step: "A", octave: 5, name: "Splash" },
  57: { step: "A", octave: 5, name: "Crash 2" },
  59: { step: "F", octave: 5, name: "Ride 2" },
};

type RawMidiNote = {
  startTick: number;
  endTick: number;
  pitch: number;
  velocity: number;
  channel: number;
};

type ParsedTrack = {
  name: string;
  channel: number;
  program: number;
  notes: RawMidiNote[];
};

const DIVISIONS = 4; // 16th-note resolution (4 subdivisions per quarter note)

export function isStandardMidi(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 14 &&
    bytes[0] === 0x4d &&
    bytes[1] === 0x54 &&
    bytes[2] === 0x68 &&
    bytes[3] === 0x64
  );
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inferTrackName(program: number, isDrum: boolean, fallbackIndex: number): string {
  if (isDrum) return "Batería";
  if (program <= 3) return "Piano";
  if (program <= 5) return "Piano eléctrico";
  if (program <= 15) return "Teclado";
  if (program <= 23) return "Órgano";
  if (program <= 25) return "Guitarra acústica";
  if (program <= 31) return "Guitarra eléctrica";
  if (program === 32) return "Contrabajo";
  if (program <= 39) return "Bajo eléctrico";
  if (program === 40) return "Violín";
  if (program === 41) return "Viola";
  if (program === 42) return "Violonchelo";
  if (program === 43) return "Contrabajo";
  if (program === 71) return "Clarinete";
  if (program === 73) return "Flauta";
  if (program >= 80 && program <= 95) return "Sintetizador";
  return `Pista ${fallbackIndex + 1}`;
}

function decomposeDuration(units: number): Array<{ dur: number; type: string; dot?: boolean }> {
  const table: Array<[number, string, boolean]> = [
    [16, "whole", false],
    [12, "half", true],
    [8, "half", false],
    [6, "quarter", true],
    [4, "quarter", false],
    [3, "eighth", true],
    [2, "eighth", false],
    [1, "16th", false],
  ];
  const out: Array<{ dur: number; type: string; dot?: boolean }> = [];
  let rem = Math.max(0, Math.round(units));
  while (rem > 0) {
    const pick = table.find(([len]) => len <= rem) ?? table[table.length - 1];
    out.push({ dur: pick[0], type: pick[1], dot: pick[2] });
    rem -= pick[0];
  }
  return out;
}

function readU16(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function readU32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) >>> 0) +
    (bytes[offset + 1] << 16) +
    (bytes[offset + 2] << 8) +
    bytes[offset + 3]
  );
}

function readVarLen(bytes: Uint8Array, start: number, end: number): { value: number; next: number } {
  let value = 0;
  let pos = start;
  for (let i = 0; i < 4 && pos < end; i++) {
    const byte = bytes[pos++];
    value = (value << 7) | (byte & 0x7f);
    if ((byte & 0x80) === 0) break;
  }
  return { value, next: pos };
}

function notePitchXml(midi: number): string {
  const clamped = Math.max(12, Math.min(108, midi));
  const [step, alter] = NOTE_STEPS[clamped % 12];
  const octave = Math.floor(clamped / 12) - 1;
  return `<pitch><step>${step}</step>${alter ? `<alter>${alter}</alter>` : ""}<octave>${octave}</octave></pitch>`;
}

export function midiToMusicXml(
  bytes: Uint8Array,
  fallbackTitle = "Partitura MIDI",
): { xml: string; parts: number; measures: number } {
  if (!isStandardMidi(bytes)) {
    throw new Error("El archivo no tiene una cabecera MIDI válida (MThd).");
  }

  const headerLen = readU32(bytes, 4);
  const format = readU16(bytes, 8);
  const trackCount = readU16(bytes, 10);
  const rawDivision = readU16(bytes, 12);
  if (rawDivision & 0x8000 || rawDivision === 0) {
    throw new Error("Este archivo MIDI usa sincronización SMPTE no soportada.");
  }
  const ppq = rawDivision;

  let offset = 8 + headerLen;
  let tempoBpm = 120;
  let beats = 4;
  let beatType = 4;
  let tempoFound = false;
  let timeSigFound = false;

  const parsedTracks: ParsedTrack[] = [];
  const decoder = new TextDecoder("utf-8", { fatal: false });

  for (let t = 0; t < trackCount && offset + 8 <= bytes.length; t++) {
    const chunkId = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3],
    );
    const chunkLen = readU32(bytes, offset + 4);
    const start = offset + 8;
    const end = Math.min(bytes.length, start + chunkLen);
    offset = start + chunkLen;
    if (chunkId !== "MTrk") continue;

    let pos = start;
    let absTick = 0;
    let runningStatus = 0;
    let trackName = "";
    const channelPrograms = new Map<number, number>();
    const active = new Map<string, { startTick: number; velocity: number }[]>();
    const notes: RawMidiNote[] = [];

    while (pos < end) {
      const vlq = readVarLen(bytes, pos, end);
      absTick += vlq.value;
      pos = vlq.next;
      if (pos >= end) break;

      let status = bytes[pos];
      if (status & 0x80) {
        pos++;
        if (status < 0xf0) runningStatus = status;
      } else {
        status = runningStatus;
      }
      if (!status) break;

      if (status === 0xff) {
        if (pos >= end) break;
        const metaType = bytes[pos++];
        const lenInfo = readVarLen(bytes, pos, end);
        const dataStart = lenInfo.next;
        const dataEnd = Math.min(end, dataStart + lenInfo.value);
        pos = dataEnd;

        if (metaType === 0x2f) break;
        if (metaType === 0x03 && !trackName) {
          trackName = decoder.decode(bytes.subarray(dataStart, dataEnd)).trim();
        } else if (metaType === 0x51 && !tempoFound && dataEnd - dataStart >= 3) {
          const usPerQuarter =
            (bytes[dataStart] << 16) | (bytes[dataStart + 1] << 8) | bytes[dataStart + 2];
          if (usPerQuarter > 0) {
            tempoBpm = Math.max(30, Math.min(260, Math.round(60_000_000 / usPerQuarter)));
            tempoFound = true;
          }
        } else if (metaType === 0x58 && !timeSigFound && dataEnd - dataStart >= 2) {
          const num = bytes[dataStart];
          const den = 2 ** bytes[dataStart + 1];
          if (num >= 1 && num <= 16 && [2, 4, 8, 16].includes(den)) {
            beats = num;
            beatType = den;
            timeSigFound = true;
          }
        }
        continue;
      }

      if (status === 0xf0 || status === 0xf7) {
        const lenInfo = readVarLen(bytes, pos, end);
        pos = Math.min(end, lenInfo.next + lenInfo.value);
        continue;
      }

      const eventType = status & 0xf0;
      const channel = status & 0x0f;
      if (eventType === 0xc0) {
        if (pos < end) channelPrograms.set(channel, bytes[pos++]);
        continue;
      }
      if (eventType === 0xd0) {
        if (pos < end) pos++;
        continue;
      }

      if (pos + 2 > end) break;
      const d1 = bytes[pos++];
      const d2 = bytes[pos++];

      if (eventType === 0x90 && d2 > 0) {
        const key = `${channel}:${d1}`;
        const stack = active.get(key) ?? [];
        stack.push({ startTick: absTick, velocity: d2 });
        active.set(key, stack);
      } else if (eventType === 0x80 || (eventType === 0x90 && d2 === 0)) {
        const key = `${channel}:${d1}`;
        const stack = active.get(key);
        const open = stack?.shift();
        if (open) {
          notes.push({
            startTick: open.startTick,
            endTick: Math.max(open.startTick + Math.round(ppq / 8), absTick),
            pitch: d1,
            velocity: open.velocity,
            channel,
          });
        }
      }
    }

    // Close any dangling note-ons cleanly
    active.forEach((stack, key) => {
      const [chStr, pitchStr] = key.split(":");
      const ch = Number(chStr);
      const pitch = Number(pitchStr);
      for (const open of stack) {
        notes.push({
          startTick: open.startTick,
          endTick: open.startTick + Math.round(ppq / 2),
          pitch,
          velocity: open.velocity,
          channel: ch,
        });
      }
    });

    if (!notes.length) continue;

    // Split SMF Type 0 or multi-channel tracks by channel so drums/bass/keys stay independent.
    const byChannel = new Map<number, RawMidiNote[]>();
    for (const note of notes) {
      const list = byChannel.get(note.channel) ?? [];
      list.push(note);
      byChannel.set(note.channel, list);
    }

    if (format === 0 || byChannel.size > 1) {
      for (const [ch, chNotes] of Array.from(byChannel.entries()).sort((a, b) => a[0] - b[0])) {
        const program = channelPrograms.get(ch) ?? 0;
        const isDrum = ch === 9;
        parsedTracks.push({
          name:
            trackName && byChannel.size === 1
              ? trackName
              : inferTrackName(program, isDrum, parsedTracks.length),
          channel: ch,
          program,
          notes: chNotes,
        });
      }
    } else {
      const ch = notes[0].channel;
      const program = channelPrograms.get(ch) ?? 0;
      const isDrum = ch === 9;
      parsedTracks.push({
        name: trackName || inferTrackName(program, isDrum, parsedTracks.length),
        channel: ch,
        program,
        notes,
      });
    }
  }

  if (!parsedTracks.length) {
    throw new Error("El archivo MIDI no contiene notas reproducibles.");
  }

  const measureUnits = Math.max(2, Math.round(beats * (16 / beatType)));
  const tickToUnit = (tick: number) => Math.round((tick / ppq) * DIVISIONS);

  let maxEndUnit = measureUnits;
  const quantizedTracks = parsedTracks.map((track) => {
    const qNotes = track.notes
      .map((n) => {
        const s = Math.max(0, tickToUnit(n.startTick));
        const e = Math.max(s + 1, tickToUnit(n.endTick));
        if (e > maxEndUnit) maxEndUnit = e;
        return { start: s, end: e, pitch: n.pitch };
      })
      .sort((a, b) => a.start - b.start || a.pitch - b.pitch);
    return { ...track, qNotes };
  });

  const totalMeasures = Math.max(1, Math.ceil(maxEndUnit / measureUnits));
  const partListXml: string[] = [];
  const partsXml: string[] = [];

  quantizedTracks.forEach((track, idx) => {
    const partId = `P${idx + 1}`;
    const isDrum = track.channel === 9;
    const safeName = xmlEscape(track.name);

    if (isDrum) {
      const usedPitches = Array.from(new Set(track.qNotes.map((n) => n.pitch))).sort((a, b) => a - b);
      const scoreInsts = usedPitches
        .map((p) => {
          const label = xmlEscape(DRUM_DISPLAY[p]?.name ?? `Percusión ${p}`);
          return `<score-instrument id="${partId}-I${p}"><instrument-name>${label}</instrument-name></score-instrument>`;
        })
        .join("");
      const midiInsts = usedPitches
        .map(
          (p) =>
            `<midi-instrument id="${partId}-I${p}"><midi-channel>10</midi-channel><midi-program>1</midi-program><midi-unpitched>${Math.min(128, p + 1)}</midi-unpitched></midi-instrument>`,
        )
        .join("");
      partListXml.push(
        `<score-part id="${partId}"><part-name>${safeName}</part-name>${scoreInsts}${midiInsts}</score-part>`,
      );
    } else {
      const midiCh = track.channel === 9 ? 1 : track.channel + 1;
      const midiProg = Math.max(1, Math.min(128, track.program + 1));
      partListXml.push(
        `<score-part id="${partId}"><part-name>${safeName}</part-name>` +
          `<score-instrument id="${partId}-I1"><instrument-name>${safeName}</instrument-name></score-instrument>` +
          `<midi-instrument id="${partId}-I1"><midi-channel>${midiCh}</midi-channel><midi-program>${midiProg}</midi-program></midi-instrument>` +
          `</score-part>`,
      );
    }

    const avgPitch =
      track.qNotes.reduce((sum, n) => sum + n.pitch, 0) / Math.max(1, track.qNotes.length);
    const clefSign = isDrum ? "percussion" : avgPitch < 55 ? "F" : "G";
    const clefLine = isDrum ? "2" : clefSign === "F" ? "4" : "2";

    const measuresOut: string[] = [];
    for (let m = 0; m < totalMeasures; m++) {
      const mStart = m * measureUnits;
      const mEnd = mStart + measureUnits;
      const attrs =
        m === 0
          ? `<attributes><divisions>${DIVISIONS}</divisions><key><fifths>0</fifths><mode>major</mode></key><time><beats>${beats}</beats><beat-type>${beatType}</beat-type></time><clef><sign>${clefSign}</sign><line>${clefLine}</line></clef></attributes>` +
            (idx === 0
              ? `<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${tempoBpm}</per-minute></metronome></direction-type><sound tempo="${tempoBpm}"/></direction>`
              : "")
          : "";

      // Collect note attacks inside this measure grouped by start offset.
      const byStart = new Map<number, { end: number; pitch: number }[]>();
      for (const n of track.qNotes) {
        if (n.start >= mStart && n.start < mEnd) {
          const list = byStart.get(n.start) ?? [];
          list.push({ end: Math.min(mEnd, n.end), pitch: n.pitch });
          byStart.set(n.start, list);
        }
      }

      const starts = Array.from(byStart.keys()).sort((a, b) => a - b);
      let cursor = mStart;
      const bodyParts: string[] = [];

      for (let si = 0; si < starts.length; si++) {
        const s = starts[si];
        if (s > cursor) {
          for (const seg of decomposeDuration(s - cursor)) {
            bodyParts.push(
              `<note><rest/><duration>${seg.dur}</duration><voice>1</voice><type>${seg.type}</type>${seg.dot ? "<dot/>" : ""}</note>`,
            );
          }
          cursor = s;
        }
        const group = byStart.get(s)!;
        const nextStart = si + 1 < starts.length ? starts[si + 1] : mEnd;
        const maxDur = Math.max(1, nextStart - s);
        const rawDur = Math.min(maxDur, Math.max(...group.map((g) => g.end - s)));
        const seg = decomposeDuration(rawDur)[0];
        const actualDur = Math.min(maxDur, seg.dur);

        // Deduplicate identical simultaneous pitches inside the same attack.
        const uniquePitches = Array.from(new Set(group.map((g) => g.pitch))).sort((a, b) => a - b);
        uniquePitches.forEach((pitch, pIdx) => {
          const chordTag = pIdx > 0 ? "<chord/>" : "";
          if (isDrum) {
            const d = DRUM_DISPLAY[pitch] ?? { step: "C", octave: 5, name: "Percusión" };
            bodyParts.push(
              `<note>${chordTag}<unpitched><display-step>${d.step}</display-step><display-octave>${d.octave}</display-octave></unpitched>` +
                `<duration>${actualDur}</duration><instrument id="${partId}-I${pitch}"/><voice>1</voice><type>${seg.type}</type>${seg.dot ? "<dot/>" : ""}</note>`,
            );
          } else {
            bodyParts.push(
              `<note>${chordTag}${notePitchXml(pitch)}<duration>${actualDur}</duration><voice>1</voice><type>${seg.type}</type>${seg.dot ? "<dot/>" : ""}</note>`,
            );
          }
        });
        cursor = s + actualDur;
      }

      if (cursor < mEnd) {
        for (const seg of decomposeDuration(mEnd - cursor)) {
          bodyParts.push(
            `<note><rest/><duration>${seg.dur}</duration><voice>1</voice><type>${seg.type}</type>${seg.dot ? "<dot/>" : ""}</note>`,
          );
        }
      }

      measuresOut.push(`<measure number="${m + 1}">${attrs}${bodyParts.join("")}</measure>`);
    }

    partsXml.push(`<part id="${partId}">${measuresOut.join("")}</part>`);
  });

  const safeTitle = xmlEscape(fallbackTitle.trim() || "Partitura MIDI");
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<score-partwise version="4.0">` +
    `<work><work-title>${safeTitle}</work-title></work>` +
    `<identification><encoding><software>Contemporáneo MIDI Converter</software></encoding></identification>` +
    `<part-list>${partListXml.join("")}</part-list>` +
    `${partsXml.join("")}` +
    `</score-partwise>`;

  return { xml, parts: quantizedTracks.length, measures: totalMeasures };
}
