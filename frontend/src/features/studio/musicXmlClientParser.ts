import type { StudioQualityIssue, StudioQualityReport } from "./types";

export const MAX_STUDIO_FILE_BYTES = 25 * 1024 * 1024;

export type DetectedPart = {
  id: string;
  name: string;
  instrument: string;
  staffCount: number;
  midiProgram: number | null;
  measureCount: number;
};

export type StudioFieldKey =
  | "title"
  | "composer"
  | "arranger"
  | "instrument"
  | "summary"
  | "tempo"
  | "musicalKey"
  | "timeSignature"
  | "level";

export type ParsedMusicXml = {
  cleanFile: File;
  originalName: string;
  sizeBytes: number;
  title: string;
  composer: string;
  arranger: string;
  instrument: string;
  summary: string;
  tempo: number | null;
  musicalKey: string;
  timeSignature: string;
  level: "beginner" | "intermediate" | "advanced" | "virtuoso";
  measureCount: number;
  noteCount: number;
  parts: DetectedPart[];
  previewXml: string;
  detected: Record<StudioFieldKey, boolean>;
  quickChecks: {
    status: "ready" | "warning";
    summary: string;
    warnings: string[];
  };
};

const MAJOR_KEYS_BY_FIFTHS: Record<number, string> = {
  [-7]: "Do♭ M",
  [-6]: "Sol♭ M",
  [-5]: "Re♭ M",
  [-4]: "La♭ M",
  [-3]: "Mi♭ M",
  [-2]: "Si♭ M",
  [-1]: "Fa M",
  0: "Do M",
  1: "Sol M",
  2: "Re M",
  3: "La M",
  4: "Mi M",
  5: "Si M",
  6: "Fa♯ M",
  7: "Do♯ M",
};

const MINOR_KEYS_BY_FIFTHS: Record<number, string> = {
  [-7]: "La♭ m",
  [-6]: "Mi♭ m",
  [-5]: "Si♭ m",
  [-4]: "Fa m",
  [-3]: "Do m",
  [-2]: "Sol m",
  [-1]: "Re m",
  0: "La m",
  1: "Mi m",
  2: "Si m",
  3: "Fa♯ m",
  4: "Do♯ m",
  5: "Sol♯ m",
  6: "Re♯ m",
  7: "La♯ m",
};

export function plural(count: number, singular: string, pluralWord: string): string {
  return `${count} ${count === 1 ? singular : pluralWord}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatStudioStatus(status: string): string {
  switch (status.toLowerCase()) {
    case "published":
      return "Publicada";
    case "review":
      return "En revisión";
    case "blocked":
      return "Con ajustes";
    case "draft":
    default:
      return "Borrador";
  }
}

export function formatStudioAccess(accessTier: string): string {
  switch (accessTier.toLowerCase()) {
    case "free":
      return "Gratis";
    case "premium":
      return "Membresía";
    case "single_sale":
      return "Venta suelta";
    case "mixed":
      return "Membresía + venta";
    default:
      return accessTier;
  }
}

export function formatStudioLevel(level: string): string {
  switch (level.toLowerCase()) {
    case "beginner":
    case "inicial":
    case "principiante":
      return "Inicial";
    case "intermediate":
    case "intermedio":
      return "Intermedio";
    case "advanced":
    case "avanzado":
      return "Avanzado";
    case "virtuoso":
      return "Virtuoso";
    case "professional":
    case "profesional":
      return "Profesional";
    default:
      return level;
  }
}

export function formatQualityStatus(status?: StudioQualityReport["status"] | string | null): string {
  switch (status) {
    case "valid":
      return "Aprobada";
    case "warning":
      return "Con avisos";
    case "blocked":
      return "Requiere corrección";
    default:
      return "Sin analizar";
  }
}

export function formatOrderStatus(status: string): string {
  switch (status.toLowerCase()) {
    case "pending":
      return "Pendiente";
    case "accepted":
      return "Aceptado";
    case "completed":
      return "Entregado";
    case "declined":
      return "Declinado";
    default:
      return status;
  }
}

export function formatAssetKind(kind: string): string {
  switch (kind.toLowerCase()) {
    case "score":
    case "musicxml":
      return "Partitura MusicXML";
    case "midi":
      return "Archivo MIDI";
    case "pdf":
      return "Partitura PDF";
    case "audio":
      return "Audio de referencia";
    default:
      return kind;
  }
}

export function formatInstrumentEs(raw: string): string {
  const key = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  if (key === "piano" || key === "grand piano" || key === "acoustic piano") return "Piano";
  if (key === "violin") return "Violín";
  if (key === "viola") return "Viola";
  if (key === "cello" || key === "violoncello") return "Violonchelo";
  if (key === "double bass" || key === "contrabass") return "Contrabajo";
  if (key === "flute" || key === "concert flute") return "Flauta";
  if (key === "clarinet" || key === "bb clarinet" || key === "clarinet in bb") return "Clarinete en Si♭";
  if (key === "classical guitar" || key === "guitarra clasica") return "Guitarra clásica";
  if (key === "guitar" || key === "guitarra") return "Guitarra";
  if (key === "ensamble de camara") return "Ensamble de cámara";
  return raw.trim();
}

export function humanizeQualityIssue(issue: StudioQualityIssue): string {
  const code = issue.code || "";
  if (code === "pitch.large-leap") {
    return "Salto amplio mayor a dos octavas en una misma voz (revisar si es intencional).";
  }
  if (code === "instrument.unknown") {
    return "Instrumento poco habitual o sin nombre estándar; conviene revisar la etiqueta de la pista.";
  }
  if (code === "instrument.program-missing") {
    return "Falta el timbre MIDI asignado a esta pista; el reproductor podría usar un piano por defecto.";
  }
  if (code === "instrument.program-nonpreferred") {
    return "El timbre asignado es compatible, pero existe un preset recomendado más natural para este instrumento.";
  }
  if (code === "instrument.program-mismatch") {
    return "El timbre MIDI no coincide con el instrumento escrito en la partitura.";
  }
  if (code === "instrument.transposition-nonpreferred") {
    return "La transposición escrita no sigue la convención habitual para este instrumento.";
  }
  if (code === "instrument.channel-missing") {
    return "Falta el canal MIDI de esta pista; el reproductor lo asignará automáticamente.";
  }
  if (code === "tempo.missing") {
    return "No se encontró una indicación de tempo inicial; puedes definirla en los datos de la obra.";
  }
  if (code === "dynamics.missing") {
    return "No se detectaron indicaciones de dinámica (p, mf, f) en la partitura.";
  }
  if (code === "range.out-of-playable") {
    return "Hay notas fuera del registro físico habitual del instrumento.";
  }
  if (code === "range.out-of-comfortable") {
    return "Algunas notas están en el registro extremo del instrumento.";
  }
  return issue.message;
}

function prettifyFilename(filename: string): string {
  return filename
    .replace(/\.(musicxml|xml)$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function readFirstText(parent: Document | Element, tagName: string): string {
  const node = parent.getElementsByTagName(tagName).item(0);
  return node?.textContent?.trim() ?? "";
}

function readInt(value: string): number | null {
  if (!value.trim()) return null;
  const num = Number.parseInt(value, 10);
  return Number.isFinite(num) ? num : null;
}

function formatKeySpanish(fifths: number, modeRaw: string): string {
  const isMinor = /minor|aeolian|dorian|phrygian|locrian/i.test(modeRaw);
  const table = isMinor ? MINOR_KEYS_BY_FIFTHS : MAJOR_KEYS_BY_FIFTHS;
  return table[fifths] ?? (isMinor ? "La m" : "Do M");
}

function estimateDifficulty(
  noteCount: number,
  measureCount: number,
  partCount: number,
  maxStaves: number,
): "beginner" | "intermediate" | "advanced" | "virtuoso" {
  const density = measureCount > 0 ? noteCount / measureCount : 0;
  let score = 0;
  if (density >= 18) score += 3;
  else if (density >= 10) score += 2;
  else if (density >= 5) score += 1;

  if (measureCount >= 180) score += 2;
  else if (measureCount >= 64) score += 1;

  if (partCount >= 4) score += 1;
  if (maxStaves >= 2) score += 1;

  if (score >= 5) return "virtuoso";
  if (score >= 3) return "advanced";
  if (score >= 1) return "intermediate";
  return "beginner";
}

function buildSuggestedDescription(params: {
  parts: DetectedPart[];
  measureCount: number;
  musicalKey: string;
  tempo: number | null;
  timeSignature: string;
}): string {
  const names = params.parts.map((p) => p.name);
  let instrumentation = "";
  if (names.length === 1) {
    instrumentation = `Obra para ${names[0].toLowerCase()}`;
  } else if (names.length === 2) {
    instrumentation = `Dúo para ${names[0].toLowerCase()} y ${names[1].toLowerCase()}`;
  } else if (names.length <= 6) {
    const listed = names.slice(0, -1).map((n) => n.toLowerCase()).join(", ");
    instrumentation = `Arreglo para ${names.length} instrumentos (${listed} y ${names[names.length - 1].toLowerCase()})`;
  } else {
    instrumentation = `Partitura de ensamble con ${names.length} instrumentos`;
  }

  const details: string[] = [];
  if (params.measureCount > 0) details.push(plural(params.measureCount, "compás", "compases"));
  if (params.musicalKey) details.push(`en ${params.musicalKey}`);
  if (params.timeSignature) details.push(`compás ${params.timeSignature}`);
  if (params.tempo) details.push(`a ${params.tempo} BPM`);

  return details.length > 0 ? `${instrumentation}, ${details.join(", ")}.` : `${instrumentation}.`;
}

function buildTwoMeasurePreviewXml(sourceDoc: Document, rootName: string, primaryPartId: string): string {
  const cloned = sourceDoc.cloneNode(true) as Document;
  const rootEl = cloned.documentElement;
  if (!rootEl) return "";

  if (rootName === "score-partwise") {
    const scoreParts = Array.from(cloned.getElementsByTagName("score-part"));
    for (const sp of scoreParts) {
      if (sp.getAttribute("id") !== primaryPartId) {
        sp.parentNode?.removeChild(sp);
      }
    }
    const partNodes = Array.from(cloned.getElementsByTagName("part"));
    for (const part of partNodes) {
      if (part.getAttribute("id") !== primaryPartId) {
        part.parentNode?.removeChild(part);
        continue;
      }
      const measures = Array.from(part.getElementsByTagName("measure"));
      for (const m of measures.slice(2)) {
        m.parentNode?.removeChild(m);
      }
    }
  } else {
    const measures = Array.from(rootEl.getElementsByTagName("measure"));
    for (const m of measures.slice(2)) {
      m.parentNode?.removeChild(m);
    }
  }

  // Also strip work/movement title inside preview so our header displays cleanly
  const work = cloned.getElementsByTagName("work").item(0);
  if (work?.parentNode) work.parentNode.removeChild(work);
  const movTitle = cloned.getElementsByTagName("movement-title").item(0);
  if (movTitle?.parentNode) movTitle.parentNode.removeChild(movTitle);

  return new XMLSerializer().serializeToString(cloned);
}

export async function stripHarmlessMusicXmlDoctype(file: File): Promise<File> {
  const lower = file.name.toLowerCase();
  if (!lower.endsWith(".musicxml") && !lower.endsWith(".xml")) return file;

  const raw = await file.text();
  if (/<!ENTITY/i.test(raw)) {
    throw new Error("El archivo MusicXML contiene declaraciones de entidades no permitidas por seguridad.");
  }

  // Strip only standard MusicXML DOCTYPE declarations (no internal subset)
  const doctypeRegex = /<!DOCTYPE\s+score-(?:partwise|timewise)\b[^[>]*>/i;
  if (!doctypeRegex.test(raw)) return file;

  const cleaned = raw.replace(doctypeRegex, "");
  return new File([cleaned], file.name, {
    type: "application/vnd.recordare.musicxml+xml",
  });
}

export async function parseMusicXmlFile(file: File): Promise<ParsedMusicXml> {
  const lower = file.name.toLowerCase();
  if (!lower.endsWith(".musicxml") && !lower.endsWith(".xml")) {
    throw new Error("Selecciona un archivo MusicXML (.musicxml o .xml).");
  }
  if (file.size === 0) {
    throw new Error("El archivo seleccionado está vacío.");
  }
  if (file.size > MAX_STUDIO_FILE_BYTES) {
    throw new Error("El archivo supera el límite de 25 MB.");
  }

  const raw = await file.text();
  if (/<!ENTITY/i.test(raw)) {
    throw new Error("El archivo MusicXML contiene declaraciones no permitidas por seguridad.");
  }

  const doctypeRegex = /<!DOCTYPE\s+score-(?:partwise|timewise)\b[^[>]*>/i;
  const cleaned = doctypeRegex.test(raw) ? raw.replace(doctypeRegex, "") : raw;
  const cleanFile =
    cleaned === raw
      ? file
      : new File([cleaned], file.name, {
          type: "application/vnd.recordare.musicxml+xml",
        });

  if (/<!DOCTYPE/i.test(cleaned)) {
    throw new Error("El archivo contiene una declaración XML no admitida.");
  }

  const doc = new DOMParser().parseFromString(cleaned, "application/xml");
  if (doc.getElementsByTagName("parsererror").length > 0) {
    throw new Error("El archivo no parece ser un XML válido.");
  }

  const rootEl = doc.documentElement;
  const rootName = rootEl?.localName || rootEl?.nodeName || "";
  if (rootName !== "score-partwise" && rootName !== "score-timewise") {
    throw new Error("El documento debe ser una partitura MusicXML (score-partwise o score-timewise).");
  }

  // Title
  const workTitle = readFirstText(doc, "work-title");
  const movementTitle = readFirstText(doc, "movement-title");
  const detectedTitle = workTitle || movementTitle;
  const title = detectedTitle || prettifyFilename(file.name);

  // Composer / Arranger
  let composer = "";
  let arranger = "";
  const creators = Array.from(doc.getElementsByTagName("creator"));
  for (const creator of creators) {
    const type = (creator.getAttribute("type") || "").toLowerCase();
    const text = creator.textContent?.trim() ?? "";
    if (!text) continue;
    if (type === "composer" && !composer) composer = text;
    if (type === "arranger" && !arranger) arranger = text;
  }

  // Parts
  const scoreParts = Array.from(doc.getElementsByTagName("score-part"));
  const bodyParts = Array.from(doc.getElementsByTagName("part"));
  const timewiseMeasures =
    rootName === "score-timewise" ? Array.from(rootEl.getElementsByTagName("measure")) : [];

  const parts: DetectedPart[] = scoreParts.map((sp, idx) => {
    const id = sp.getAttribute("id") || `P${idx + 1}`;
    const rawName = readFirstText(sp, "part-name") || `Pista ${idx + 1}`;
    const name = formatInstrumentEs(rawName);
    const scoreInstrument = sp.getElementsByTagName("score-instrument").item(0);
    const instName = scoreInstrument ? readFirstText(scoreInstrument, "instrument-name") : "";
    const midiInst = sp.getElementsByTagName("midi-instrument").item(0);
    const midiProgram = midiInst ? readInt(readFirstText(midiInst, "midi-program")) : null;

    const partNode = bodyParts.find((p) => p.getAttribute("id") === id);
    const measureCount =
      rootName === "score-partwise"
        ? partNode?.getElementsByTagName("measure").length ?? 0
        : timewiseMeasures.filter((m) =>
            Array.from(m.getElementsByTagName("part")).some((p) => p.getAttribute("id") === id),
          ).length;

    const staffCount = Math.max(
      1,
      ...Array.from(partNode?.getElementsByTagName("staves") ?? [])
        .map((n) => readInt(n.textContent ?? ""))
        .filter((v): v is number => v !== null),
    );

    return {
      id,
      name,
      instrument: formatInstrumentEs(instName || rawName),
      staffCount,
      midiProgram,
      measureCount,
    };
  });

  const measureCount = parts.length ? Math.max(...parts.map((p) => p.measureCount)) : 0;
  if (!parts.length || measureCount === 0) {
    throw new Error("El MusicXML no contiene pistas ni compases reproducibles.");
  }

  // Note count (excluding rests)
  const allNotes = Array.from(doc.getElementsByTagName("note"));
  const noteCount = allNotes.filter((n) => n.getElementsByTagName("rest").length === 0).length;

  // Tempo
  let tempo: number | null = null;
  const sounds = Array.from(doc.getElementsByTagName("sound"));
  for (const s of sounds) {
    const rawTempo = s.getAttribute("tempo");
    if (rawTempo) {
      const parsed = Math.round(Number(rawTempo));
      if (Number.isFinite(parsed) && parsed >= 20 && parsed <= 400) {
        tempo = parsed;
        break;
      }
    }
  }
  if (tempo === null) {
    const perMinute = readFirstText(doc, "per-minute");
    const parsed = Math.round(Number(perMinute));
    if (Number.isFinite(parsed) && parsed >= 20 && parsed <= 400) {
      tempo = parsed;
    }
  }

  // Key signature
  let musicalKey = "";
  const firstKey = doc.getElementsByTagName("key").item(0);
  if (firstKey) {
    const fifths = readInt(readFirstText(firstKey, "fifths"));
    const mode = readFirstText(firstKey, "mode");
    if (fifths !== null && fifths >= -7 && fifths <= 7) {
      musicalKey = formatKeySpanish(fifths, mode);
    }
  }

  // Time signature
  let timeSignature = "";
  const firstTime = doc.getElementsByTagName("time").item(0);
  if (firstTime) {
    const beats = readInt(readFirstText(firstTime, "beats"));
    const beatType = readInt(readFirstText(firstTime, "beat-type"));
    if (beats && beatType && beats > 0 && beatType > 0) {
      timeSignature = `${beats}/${beatType}`;
    }
  }

  // Instrumentation summary label
  let instrument = "";
  if (parts.length === 1) {
    instrument = parts[0].name;
  } else if (parts.length === 2) {
    const candidate = `Dúo (${parts[0].name} y ${parts[1].name})`;
    instrument = candidate.length <= 80 ? candidate : "Ensamble de cámara";
  } else if (parts.length <= 7) {
    instrument = "Ensamble de cámara";
  } else {
    instrument = "Orquesta";
  }

  const maxStaves = Math.max(...parts.map((p) => p.staffCount));
  const level = estimateDifficulty(noteCount, measureCount, parts.length, maxStaves);
  const summary = buildSuggestedDescription({
    parts,
    measureCount,
    musicalKey,
    tempo,
    timeSignature,
  });

  // Quick client-side warnings
  const warnings: string[] = [];
  if (!tempo) warnings.push("No se detectó un tempo inicial; puedes escribirlo manualmente.");
  if (parts.some((p) => p.midiProgram === null)) {
    warnings.push("Alguna pista no declara timbre MIDI; el reproductor usará uno por defecto.");
  }

  // Primary part for 2-measure preview (prefer piano, else first part)
  const pianoPart = parts.find((p) => /piano/i.test(p.name) || /piano/i.test(p.instrument));
  const primaryPartId = (pianoPart ?? parts[0]).id;
  const previewXml = buildTwoMeasurePreviewXml(doc, rootName, primaryPartId);

  return {
    cleanFile,
    originalName: file.name,
    sizeBytes: file.size,
    title,
    composer,
    arranger,
    instrument,
    summary,
    tempo,
    musicalKey,
    timeSignature,
    level,
    measureCount,
    noteCount,
    parts,
    previewXml,
    detected: {
      title: Boolean(detectedTitle),
      composer: Boolean(composer),
      arranger: Boolean(arranger),
      instrument: parts.length > 0,
      summary: Boolean(summary),
      tempo: tempo !== null,
      musicalKey: Boolean(musicalKey),
      timeSignature: Boolean(timeSignature),
      level: noteCount > 0,
    },
    quickChecks: {
      status: warnings.length > 0 ? "warning" : "ready",
      summary:
        warnings.length > 0
          ? `Listo con ${plural(warnings.length, "aviso", "avisos")} · ${plural(measureCount, "compás", "compases")} · ${plural(parts.length, "pista", "pistas")}`
          : `Aprobada · ${plural(measureCount, "compás", "compases")} · 0 errores`,
      warnings,
    },
  };
}
