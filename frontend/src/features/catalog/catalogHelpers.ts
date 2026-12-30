export type UrtextCoverTheme = {
  key: string;
  bg: string;
  border: string;
  innerBorder: string;
  text: string;
  muted: string;
  accent: string;
  badgeBg: string;
  badgeText: string;
  emblemSrc: string;
  emblemAlt: string;
  emblemClass: "emblemTall" | "emblemPiano" | "emblemWide";
  isDark: boolean;
};

const LEVEL_MAP: Record<string, string> = {
  beginner: "Inicial",
  inicial: "Inicial",
  principiante: "Inicial",
  intermediate: "Intermedio",
  intermedio: "Intermedio",
  advanced: "Avanzado",
  avanzado: "Avanzado",
  virtuoso: "Virtuoso",
  professional: "Profesional",
  profesional: "Profesional",
};

const ACCESS_MAP: Record<string, { label: string; tone: "free" | "premium" | "sale" | "mixed" }> = {
  free: { label: "Libre", tone: "free" },
  premium: { label: "Membresía", tone: "premium" },
  single_sale: { label: "Compra individual", tone: "sale" },
  mixed: { label: "Mixta", tone: "mixed" },
};

const KEY_ROOT_ES: Record<string, string> = {
  C: "Do",
  D: "Re",
  E: "Mi",
  F: "Fa",
  G: "Sol",
  A: "La",
  B: "Si",
};

const ASSET_KIND_ES: Record<string, string> = {
  musicxml: "Partitura MusicXML",
  mxl: "Partitura MusicXML",
  xml: "Partitura MusicXML",
  pdf: "Partitura PDF",
  midi: "Archivo MIDI",
  audio: "Audio de referencia",
  mp3: "Audio MP3",
  wav: "Audio WAV",
};

const HIDDEN_QA_TAGS = new Set(["e2e", "musicxml", "qa", "test", "demo-qa"]);

function stripAccents(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function formatComposer(name: string): string {
  const clean = name.trim();
  if (/^contemporaneo(\s+qa)?$/i.test(stripAccents(clean))) {
    return "Contemporáneo";
  }
  return clean;
}

export function formatInstrument(name: string): string {
  const clean = name.trim();
  const normalized = stripAccents(clean);
  if (normalized === "ensamble de camara") return "Ensamble de cámara";
  if (normalized === "guitarra clasica") return "Guitarra clásica";
  if (normalized === "violin") return "Violín";
  if (normalized === "clarinete en si bemol") return "Clarinete en Si♭";
  return clean;
}

export function formatLevel(level: string): string {
  const key = stripAccents(level);
  return LEVEL_MAP[key] ?? level;
}

export function formatAccessTier(tier: string): { label: string; tone: "free" | "premium" | "sale" | "mixed" } {
  const key = stripAccents(tier);
  return ACCESS_MAP[key] ?? { label: "Edición editorial", tone: "mixed" };
}

export function formatMusicalKey(key: string | null | undefined): string {
  if (!key?.trim()) return "Según partitura";
  const trimmed = key.trim();
  const match = trimmed.match(/^([A-G])([#b♯♭]?)(m|min|maj|M)?$/i);
  if (!match) return trimmed;
  const root = KEY_ROOT_ES[match[1].toUpperCase()] ?? match[1];
  const acc =
    match[2] === "#" || match[2] === "♯"
      ? "♯"
      : match[2] === "b" || match[2] === "♭"
        ? "♭"
        : "";
  const isMinor = match[3]?.toLowerCase() === "m" || match[3]?.toLowerCase() === "min";
  return `${root}${acc} ${isMinor ? "m" : "M"}`;
}

export function formatAssetKind(kind: string): string {
  const key = stripAccents(kind);
  return ASSET_KIND_ES[key] ?? kind.toUpperCase();
}

export function filterPublicTags<T extends { name: string; slug?: string }>(tags: T[]): T[] {
  return tags.filter((tag) => {
    const slugKey = stripAccents(tag.slug ?? tag.name);
    return !HIDDEN_QA_TAGS.has(slugKey);
  });
}

export function formatPriceUsd(priceCents: number | null | undefined): string | null {
  if (!priceCents || priceCents <= 0) return null;
  return `$${(priceCents / 100).toFixed(2)}`;
}

export function formatWorkTitle(title: string): string {
  const clean = title.trim();
  if (/^estudio contemporaneo$/i.test(stripAccents(clean))) {
    return "Estudio Contemporáneo";
  }
  return clean;
}

export function getInstrumentEmblem(instrument: string): {
  src: string;
  alt: string;
  emblemClass: "emblemTall" | "emblemPiano" | "emblemWide";
} {
  const key = stripAccents(instrument);
  if (key.includes("guitarra")) {
    return { src: "/instruments/guitar-stage.webp", alt: "Guitarra clásica", emblemClass: "emblemTall" };
  }
  if (key.includes("piano") || key.includes("teclado")) {
    return { src: "/instruments/piano-grand-emblem.webp", alt: "Piano de cola", emblemClass: "emblemPiano" };
  }
  if (key.includes("flauta")) {
    return { src: "/instruments/flute-stage.webp", alt: "Flauta", emblemClass: "emblemWide" };
  }
  if (key.includes("clarinete")) {
    return { src: "/instruments/clarinet-stage.webp", alt: "Clarinete", emblemClass: "emblemWide" };
  }
  return { src: "/instruments/violin-stage.webp", alt: "Cuerdas y ensamble", emblemClass: "emblemTall" };
}

const URTEXT_PALETTES: Array<Omit<UrtextCoverTheme, "emblemSrc" | "emblemAlt" | "emblemClass">> = [
  {
    key: "vino",
    bg: "linear-gradient(155deg, #4f1c20 0%, #341114 100%)",
    border: "#5d272c",
    innerBorder: "rgba(241, 212, 184, 0.28)",
    text: "#fbf3e8",
    muted: "rgba(243, 224, 206, 0.78)",
    accent: "#d69e72",
    badgeBg: "#933a20",
    badgeText: "#fff7ee",
    isDark: true,
  },
  {
    key: "salvia",
    bg: "linear-gradient(160deg, #eae7d8 0%, #dcd7c2 100%)",
    border: "#d1cbb2",
    innerBorder: "rgba(63, 56, 39, 0.20)",
    text: "#241d15",
    muted: "#5f5646",
    accent: "#8d3f21",
    badgeBg: "rgba(255, 253, 248, 0.78)",
    badgeText: "#3a3123",
    isDark: false,
  },
  {
    key: "niebla",
    bg: "linear-gradient(160deg, #dfe4e6 0%, #cfd6d9 100%)",
    border: "#c1c9cd",
    innerBorder: "rgba(38, 49, 54, 0.18)",
    text: "#1d2528",
    muted: "#4f5c61",
    accent: "#8d3f21",
    badgeBg: "rgba(255, 253, 249, 0.8)",
    badgeText: "#273338",
    isDark: false,
  },
  {
    key: "terracota",
    bg: "linear-gradient(160deg, #d79c73 0%, #bd7b52 100%)",
    border: "#b16e45",
    innerBorder: "rgba(42, 21, 15, 0.22)",
    text: "#24130d",
    muted: "rgba(42, 21, 15, 0.78)",
    accent: "#4e1d0d",
    badgeBg: "#2a150f",
    badgeText: "#fff6ec",
    isDark: false,
  },
  {
    key: "marfil",
    bg: "linear-gradient(160deg, #f5efe3 0%, #e9decb 100%)",
    border: "#dbceb8",
    innerBorder: "rgba(86, 65, 44, 0.19)",
    text: "#251912",
    muted: "#645344",
    accent: "#933a20",
    badgeBg: "rgba(255, 253, 249, 0.86)",
    badgeText: "#4d3c2f",
    isDark: false,
  },
  {
    key: "ocre",
    bg: "linear-gradient(160deg, #e7d4b6 0%, #d7bf98 100%)",
    border: "#cbb086",
    innerBorder: "rgba(69, 49, 25, 0.22)",
    text: "#251a11",
    muted: "#5f4c38",
    accent: "#8d3f21",
    badgeBg: "rgba(255, 252, 245, 0.82)",
    badgeText: "#4c3723",
    isDark: false,
  },
  {
    key: "pizarra",
    bg: "linear-gradient(160deg, #4b475d 0%, #302d40 100%)",
    border: "#3e3a50",
    innerBorder: "rgba(239, 229, 216, 0.24)",
    text: "#faf4ec",
    muted: "rgba(235, 226, 214, 0.78)",
    accent: "#e3b488",
    badgeBg: "rgba(255, 250, 244, 0.16)",
    badgeText: "#f9ede0",
    isDark: true,
  },
];

const SLUG_THEME_HINT: Record<string, string> = {
  "aurora-de-cristal": "vino",
  "sinfonia-5": "salvia",
  "clair-de-lune": "niebla",
  "contemporaneo-demo": "terracota",
  "gymnopedie-1": "marfil",
  "minueto-en-sol-mayor": "ocre",
  "claro-de-luna": "pizarra",
};

function hashString(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function getUrtextCoverTheme(work: { slug: string; instrument: string }): UrtextCoverTheme {
  const hintedKey = SLUG_THEME_HINT[work.slug];
  const palette =
    URTEXT_PALETTES.find((p) => p.key === hintedKey) ??
    URTEXT_PALETTES[hashString(work.slug) % URTEXT_PALETTES.length];
  const emblem = getInstrumentEmblem(work.instrument);
  return {
    ...palette,
    emblemSrc: emblem.src,
    emblemAlt: emblem.alt,
    emblemClass: emblem.emblemClass,
  };
}
