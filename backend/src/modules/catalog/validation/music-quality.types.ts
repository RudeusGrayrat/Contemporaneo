export type MusicQualitySeverity = "error" | "warning" | "info";
export type MusicQualityStatus = "valid" | "warning" | "blocked";

export type MusicQualityIssue = {
  code: string;
  severity: MusicQualitySeverity;
  message: string;
  partId?: string;
  partName?: string;
  measure?: number;
  details?: Record<string, string | number | boolean | null>;
};

export type MusicQualityPartReport = {
  sourceId: string;
  name: string;
  canonicalInstrumentId: string | null;
  canonicalInstrument: string | null;
  midiProgram: number | null;
  midiChannel: number | null;
  noteCount: number;
  measureCount: number;
  soundingRange: { min: number; max: number } | null;
  transpositionTotals: number[];
  writtenKeyFifths: number | null;
  issueCounts: Record<MusicQualitySeverity, number>;
};

export type MusicQualityReport = {
  version: 1;
  contract: "musicxml-gm-quality-v1";
  status: MusicQualityStatus;
  summary: {
    errors: number;
    warnings: number;
    infos: number;
    truncatedIssues: number;
  };
  metrics: {
    parts: number;
    measures: number;
    notes: number;
    tempoEvents: number;
    dynamicEvents: number;
  };
  parts: MusicQualityPartReport[];
  issues: MusicQualityIssue[];
};
