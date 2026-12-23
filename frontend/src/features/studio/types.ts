export type StudioAsset = {
  id: string;
  code: string;
  kind: string;
  originalName: string;
  mimeType: string;
  checksum: string;
  sizeBytes: number;
  access: string;
  downloadable: boolean;
  isPreview: boolean;
  validationStatus: string;
  processingStatus: string;
};

export type StudioPart = {
  id: string;
  code: string;
  sourceId: string | null;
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
  sortOrder: number;
};

export type StudioQualityIssue = {
  code: string;
  severity: "error" | "warning" | "info";
  message: string;
  partId?: string;
  partName?: string;
  measure?: number;
};

export type StudioQualityReport = {
  version: number;
  contract: string;
  status: "valid" | "warning" | "blocked";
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
  issues: StudioQualityIssue[];
};

export type StudioVersion = {
  id: string;
  version: number;
  sourceFormat: string;
  status: string;
  validationStatus: string;
  validationReport: {
    score?: {
      root?: string;
      partCount?: number;
      measures?: number;
    };
    quality?: StudioQualityReport;
    [key: string]: unknown;
  };
  assets: StudioAsset[];
};

export type StudioEdition = {
  id: string;
  slug: string;
  title: string;
  instrument: string;
  accessTier: string;
  status: string;
  isDefault: boolean;
  origin: string;
  editorialStatus: string;
  sourceEditionId: string | null;
  transformationKind: string | null;
  parts: StudioPart[];
  versions: StudioVersion[];
};

export type StudioWork = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  composer: string;
  arranger: string | null;
  instrument: string;
  level: string;
  tempo: number | null;
  musicalKey: string | null;
  timeSignature: string | null;
  status: "draft" | "review" | "published" | "blocked";
  visibility: string;
  accessTier: string;
  priceCents?: number | null;
  youtubeUrl?: string | null;
  reviewNote: string | null;
  editions: StudioEdition[];
  updatedAt: string;
};