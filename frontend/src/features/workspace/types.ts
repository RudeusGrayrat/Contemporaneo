export type PlaybackManifest = {
  manifestVersion: number;
  engine: "alphatab";
  viewer: {
    status: "guest" | "authenticated";
    id: string | null;
    displayName: string;
    roles: Array<"guest" | "user" | "member" | "creator" | "admin">;
    subscriptionTier: "none" | "free" | "plus" | "pro";
    creatorStatus: "none" | "pending" | "active" | "suspended";
    experienceLevel?: "beginner" | "student" | "professional";
    permissions: string[];
  };
  work: {
    id: string;
    slug: string;
    title: string;
    composer: string;
    arranger: string | null;
    summary: string;
    level?: string;
    tempo: number | null;
    musicalKey: string | null;
    timeSignature: string | null;
    accessTier?: string;
    priceCents?: number | null;
    youtubeUrl?: string | null;
    hasPurchased?: boolean;
  };
  availableEditions: Array<{
    id: string;
    slug: string;
    title: string;
    instrument: string;
    accessTier: string;
    isDefault: boolean;
    origin: string;
    editorialStatus: string;
    sourceEditionId: string | null;
  }>;
  edition: {
    id: string;
    slug: string;
    title: string;
    instrument: string;
    accessTier: string;
    origin: string;
    editorialStatus: string;
    sourceEditionId: string | null;
    transformationKind: string | null;
  };
  scoreVersion: {
    id: string;
    version: number;
    sourceFormat: string;
  };
  parts: Array<{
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
  }>;
  source: {
    assetId: string;
    url: string;
    mimeType: string;
    originalName: string;
    checksum: string;
    access: string;
  };
  downloads?: Array<{
    id: string;
    code: string;
    kind: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    access: string;
    allowed: boolean;
  }>;
  capabilities: {
    canPreview: boolean;
    canPlayFull: boolean;
    canSaveProgress: boolean;
    canCreateLoops: boolean;
    canAnnotate: boolean;
    canDownload: boolean;
    canManage: boolean;
  };
  limitation: null | {
    type: "preview";
    startMeasure: number;
    endMeasure: number;
    reason: string;
  };
};
