import { BadRequestException, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { DOMParser, Element as XmlElement, XMLSerializer } from "@xmldom/xmldom";
import { createHash } from "node:crypto";
import { basename, extname } from "node:path";
import { MusicQualityReport } from "./music-quality.types";
import { MusicXmlQualityGateService } from "./musicxml-quality-gate.service";

export type UploadSlot = "score" | "midi" | "pdf" | "audio";

export type ValidatedUpload = {
  slot: UploadSlot;
  originalName: string;
  mimeType: string;
  extension: string;
  checksum: string;
  sizeBytes: number;
  buffer: Buffer;
  report: Record<string, unknown>;
};

export type MusicXmlPartAnalysis = {
  sourceId: string;
  code: string;
  name: string;
  abbreviation: string | null;
  instrument: string;
  instrumentSound: string | null;
  midiProgram: number | null;
  midiChannel: number | null;
  measureCount: number;
  staffCount: number;
  transpositionDiatonic: number | null;
  transpositionChromatic: number;
  transpositionOctave: number;
  supportsTablature: boolean;
  tuning: Array<{ line: number; step: string; alter: number; octave: number }>;
};

export type MusicXmlAnalysisReport = Record<string, unknown> & {
  root: "score-partwise" | "score-timewise";
  partCount: number;
  measures: number;
  parts: MusicXmlPartAnalysis[];
  quality: MusicQualityReport;
};

@Injectable()
export class MusicFileValidatorService {
  private readonly maxFileBytes: number;
  private readonly previewMeasureCount: number;

  constructor(
    configService: ConfigService,
    private readonly qualityGate: MusicXmlQualityGateService,
  ) {
    this.maxFileBytes = configService.getOrThrow<number>("app.storage.uploadMaxFileBytes");
    this.previewMeasureCount = configService.getOrThrow<number>("app.storage.previewMeasureCount");
  }

  validate(slot: UploadSlot, file: Express.Multer.File): ValidatedUpload {
    if (!file?.buffer?.length) throw new BadRequestException("El archivo " + slot + " esta vacio.");
    if (file.size > this.maxFileBytes) {
      throw new BadRequestException("El archivo " + slot + " supera el limite permitido.");
    }

    const extension = extname(file.originalname).toLowerCase();
    const originalName = this.safeFilename(file.originalname);
    const common = {
      slot,
      originalName,
      checksum: createHash("sha256").update(file.buffer).digest("hex"),
      sizeBytes: file.size,
      buffer: file.buffer,
    };

    if (slot === "score") {
      if (![".musicxml", ".xml"].includes(extension)) {
        throw new BadRequestException("La partitura principal debe ser MusicXML (.musicxml o .xml).");
      }
      return {
        ...common,
        extension: ".musicxml",
        mimeType: "application/vnd.recordare.musicxml+xml",
        report: this.inspectMusicXml(file.buffer),
      };
    }

    if (slot === "midi") {
      if (file.buffer.length < 14 || ![".mid", ".midi"].includes(extension) || file.buffer.subarray(0, 4).toString("ascii") !== "MThd") {
        throw new BadRequestException("El MIDI no tiene una cabecera valida.");
      }
      return {
        ...common,
        extension: ".mid",
        mimeType: "audio/midi",
        report: {
          format: file.buffer.readUInt16BE(8),
          tracks: file.buffer.readUInt16BE(10),
          division: file.buffer.readUInt16BE(12),
        },
      };
    }

    if (slot === "pdf") {
      if (extension !== ".pdf" || file.buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
        throw new BadRequestException("El PDF no tiene una firma valida.");
      }
      return {
        ...common,
        extension: ".pdf",
        mimeType: "application/pdf",
        report: { signature: file.buffer.subarray(0, 8).toString("ascii") },
      };
    }

    return {
      ...common,
      ...this.inspectAudio(extension, file.buffer),
    };
  }

  createMusicXmlPreview(source: Buffer) {
    const document = this.parseMusicXml(source);
    const rootElement = document.documentElement;
    if (!rootElement) throw new BadRequestException("El MusicXML no tiene un elemento raiz.");
    const root = rootElement.localName || rootElement.nodeName;

    if (root === "score-timewise") {
      const measures = Array.from(rootElement.getElementsByTagName("measure"));
      for (const measure of measures.slice(this.previewMeasureCount)) {
        measure.parentNode?.removeChild(measure);
      }
    } else {
      const parts = Array.from(document.getElementsByTagName("part"));
      for (const part of parts) {
        const measures = Array.from(part.getElementsByTagName("measure"));
        for (const measure of measures.slice(this.previewMeasureCount)) {
          measure.parentNode?.removeChild(measure);
        }
      }
    }

    const buffer = Buffer.from(new XMLSerializer().serializeToString(document), "utf8");
    return {
      buffer,
      checksum: createHash("sha256").update(buffer).digest("hex"),
      sizeBytes: buffer.length,
      report: {
        ...this.inspectMusicXml(buffer),
        generated: true,
        previewMeasureCount: this.previewMeasureCount,
      },
    };
  }

  private inspectMusicXml(buffer: Buffer): MusicXmlAnalysisReport {
    const document = this.parseMusicXml(buffer);
    const rootElement = document.documentElement;
    if (!rootElement) throw new BadRequestException("El MusicXML no tiene un elemento raiz.");
    const root = (rootElement.localName || rootElement.nodeName) as MusicXmlAnalysisReport["root"];
    const scoreParts = Array.from(document.getElementsByTagName("score-part"));
    const scoreBodyParts = Array.from(document.getElementsByTagName("part"));
    const timewiseMeasures = root === "score-timewise"
      ? Array.from(rootElement.getElementsByTagName("measure"))
      : [];

    const usedCodes = new Set<string>();
    const parts = scoreParts.map((scorePart, index) => {
      const sourceId = scorePart.getAttribute("id") || "P" + (index + 1);
      const partNode = scoreBodyParts.find((part) => part.getAttribute("id") === sourceId);
      const measureCount = root === "score-partwise"
        ? partNode?.getElementsByTagName("measure").length ?? 0
        : timewiseMeasures.filter((measure) =>
            Array.from(measure.getElementsByTagName("part"))
              .some((part) => part.getAttribute("id") === sourceId),
          ).length;
      const partName = this.nodeText(scorePart, "part-name") || "Parte " + (index + 1);
      const scoreInstrument = scorePart.getElementsByTagName("score-instrument").item(0);
      const instrumentName = scoreInstrument
        ? this.nodeText(scoreInstrument, "instrument-name")
        : "";
      const midiInstrument = scorePart.getElementsByTagName("midi-instrument").item(0);
      const staffCount = Math.max(
        1,
        ...Array.from(partNode?.getElementsByTagName("staves") ?? [])
          .map((node) => this.integerText(node.textContent))
          .filter((value): value is number => value !== null),
      );
      const transpose = partNode?.getElementsByTagName("transpose").item(0) ?? null;
      const staffTunings = Array.from(partNode?.getElementsByTagName("staff-tuning") ?? []);
      const instrument = instrumentName || partName;
      const code = this.uniquePartCode(sourceId || partName, usedCodes, index);
      const tuning = staffTunings.map((staffTuning, tuningIndex) => ({
        line: this.integerText(staffTuning.getAttribute("line")) ?? tuningIndex + 1,
        step: this.nodeText(staffTuning, "tuning-step") || "C",
        alter: this.integerText(this.nodeText(staffTuning, "tuning-alter")) ?? 0,
        octave: this.integerText(this.nodeText(staffTuning, "tuning-octave")) ?? 4,
      }));

      return {
        sourceId,
        code,
        name: partName,
        abbreviation: this.nodeText(scorePart, "part-abbreviation") || null,
        instrument,
        instrumentSound: scoreInstrument
          ? this.nodeText(scoreInstrument, "instrument-sound") || null
          : null,
        midiProgram: midiInstrument
          ? this.integerText(this.nodeText(midiInstrument, "midi-program"))
          : null,
        midiChannel: midiInstrument
          ? this.integerText(this.nodeText(midiInstrument, "midi-channel"))
          : null,
        measureCount,
        staffCount,
        transpositionDiatonic: transpose
          ? this.integerText(this.nodeText(transpose, "diatonic"))
          : null,
        transpositionChromatic: transpose
          ? this.integerText(this.nodeText(transpose, "chromatic")) ?? 0
          : 0,
        transpositionOctave: transpose
          ? this.integerText(this.nodeText(transpose, "octave-change")) ?? 0
          : 0,
        supportsTablature:
          tuning.length > 0 || /guitar|guitarra|bass|bajo|ukulele|lute|laud/i.test(instrument),
        tuning,
      };
    });

    if (!parts.length || !parts.some((part) => part.measureCount > 0)) {
      throw new BadRequestException("El MusicXML no contiene partes y compases reproducibles.");
    }

    return {
      root,
      partCount: parts.length,
      measures: Math.max(...parts.map((part) => part.measureCount)),
      parts,
      quality: this.qualityGate.evaluate(document, root),
    };
  }

  private nodeText(parent: XmlElement, tagName: string) {
    const element = parent.getElementsByTagName(tagName).item(0);
    return element?.textContent?.trim() ?? "";
  }

  private integerText(value: string | null | undefined) {
    if (!value?.trim()) return null;
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private uniquePartCode(value: string, usedCodes: Set<string>, index: number) {
    const base = value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 64) || "part-" + (index + 1);
    let code = base;
    let suffix = 2;
    while (usedCodes.has(code)) code = base + "-" + suffix++;
    usedCodes.add(code);
    return code;
  }

  private parseMusicXml(buffer: Buffer) {
    const source = buffer.toString("utf8");
    if (/<!DOCTYPE|<!ENTITY/i.test(source)) {
      throw new BadRequestException("El MusicXML contiene declaraciones no permitidas.");
    }

    const issues: string[] = [];
    const document = new DOMParser({
      onError: (level, message) => {
        if (level !== "warning") issues.push(message);
      },
    }).parseFromString(source, "application/xml");

    const root = document.documentElement?.localName || document.documentElement?.nodeName || "";
    if (issues.length || !["score-partwise", "score-timewise"].includes(root)) {
      throw new BadRequestException("El contenido no es un documento MusicXML valido.");
    }
    return document;
  }

  private inspectAudio(extension: string, buffer: Buffer) {
    const ascii4 = buffer.subarray(0, 4).toString("ascii");
    const isWave = ascii4 === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WAVE";
    const isFlac = ascii4 === "fLaC";
    const isOgg = ascii4 === "OggS";
    const isM4a = buffer.subarray(4, 8).toString("ascii") === "ftyp";
    const isMp3 = buffer.subarray(0, 3).toString("ascii") === "ID3" || (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0);

    const matches =
      (extension === ".wav" && isWave && { extension: ".wav", mimeType: "audio/wav" }) ||
      (extension === ".flac" && isFlac && { extension: ".flac", mimeType: "audio/flac" }) ||
      (extension === ".ogg" && isOgg && { extension: ".ogg", mimeType: "audio/ogg" }) ||
      ([".m4a", ".mp4"].includes(extension) && isM4a && { extension: ".m4a", mimeType: "audio/mp4" }) ||
      (extension === ".mp3" && isMp3 && { extension: ".mp3", mimeType: "audio/mpeg" });

    if (!matches) throw new BadRequestException("El audio no coincide con un formato permitido.");
    return { ...matches, report: { container: matches.extension.slice(1) } };
  }

  private safeFilename(value: string) {
    return basename(value)
      .replace(/[\u0000-\u001f\u007f]/g, "")
      .replace(/[^a-zA-Z0-9._ ()-]/g, "_")
      .slice(0, 180) || "archivo";
  }
}