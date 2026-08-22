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
    permissions: string[];
  };
  work: {
    id: string;
    slug: string;
    title: string;
    composer: string;
    arranger: string | null;
    summary: string;
    tempo: number | null;
    musicalKey: string | null;
    timeSignature: string | null;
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
