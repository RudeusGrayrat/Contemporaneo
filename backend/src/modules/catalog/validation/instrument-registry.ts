export type InstrumentTranspositionProfile = {
  preferredTotals: readonly number[];
  acceptedTotals: readonly number[];
  required: boolean;
};

export type CanonicalInstrumentProfile = {
  id: string;
  label: string;
  aliases: readonly string[];
  soundTokens: readonly string[];
  preferredPrograms: readonly number[];
  compatiblePrograms: readonly number[];
  playableRange?: readonly [number, number];
  comfortableRange?: readonly [number, number];
  transposition: InstrumentTranspositionProfile;
  percussion?: boolean;
};

const neutral = (acceptedTotals: readonly number[] = [0]): InstrumentTranspositionProfile => ({
  preferredTotals: [0],
  acceptedTotals,
  required: false,
});

const fixed = (total: number, acceptedTotals: readonly number[] = [total]): InstrumentTranspositionProfile => ({
  preferredTotals: [total],
  acceptedTotals,
  required: true,
});

const range = (start: number, end: number) =>
  Array.from({ length: end - start + 1 }, (_, index) => start + index);

export const canonicalInstruments: readonly CanonicalInstrumentProfile[] = [
  { id: "clarinet-bass", label: "Clarinete bajo en Si bemol", aliases: ["bass clarinet", "clarinete bajo"], soundTokens: ["clarinet.bass"], preferredPrograms: [72], compatiblePrograms: [72], playableRange: [34, 79], comfortableRange: [38, 74], transposition: fixed(-14) },
  { id: "clarinet-bb", label: "Clarinete en Si bemol", aliases: ["clarinet in bb", "bb clarinet", "clarinete en si bemol", "clarinete sib"], soundTokens: ["clarinet.bflat", "clarinet.bb"], preferredPrograms: [72], compatiblePrograms: [72], playableRange: [50, 94], comfortableRange: [53, 88], transposition: fixed(-2) },
  { id: "clarinet-a", label: "Clarinete en La", aliases: ["clarinet in a", "a clarinet", "clarinete en la"], soundTokens: ["clarinet.a"], preferredPrograms: [72], compatiblePrograms: [72], playableRange: [49, 93], comfortableRange: [52, 86], transposition: fixed(-3) },
  { id: "saxophone-baritone", label: "Saxofon baritono", aliases: ["baritone saxophone", "baritone sax", "saxofon baritono"], soundTokens: ["saxophone.baritone"], preferredPrograms: [68], compatiblePrograms: [68], playableRange: [25, 68], comfortableRange: [33, 63], transposition: fixed(-21) },
  { id: "saxophone-tenor", label: "Saxofon tenor", aliases: ["tenor saxophone", "tenor sax", "saxofon tenor"], soundTokens: ["saxophone.tenor"], preferredPrograms: [67], compatiblePrograms: [67], playableRange: [34, 77], comfortableRange: [38, 72], transposition: fixed(-14) },
  { id: "saxophone-alto", label: "Saxofon alto", aliases: ["alto saxophone", "alto sax", "saxofon alto"], soundTokens: ["saxophone.alto"], preferredPrograms: [66], compatiblePrograms: [66], playableRange: [49, 92], comfortableRange: [53, 87], transposition: fixed(-9) },
  { id: "saxophone-soprano", label: "Saxofon soprano", aliases: ["soprano saxophone", "soprano sax", "saxofon soprano"], soundTokens: ["saxophone.soprano"], preferredPrograms: [65], compatiblePrograms: [65], playableRange: [56, 91], comfortableRange: [58, 86], transposition: fixed(-2) },
  { id: "english-horn", label: "Corno ingles", aliases: ["english horn", "cor anglais", "corno ingles"], soundTokens: ["english-horn", "englishhorn"], preferredPrograms: [70], compatiblePrograms: [70], playableRange: [52, 81], comfortableRange: [55, 77], transposition: fixed(-7) },
  { id: "trumpet-bb", label: "Trompeta en Si bemol", aliases: ["trumpet in bb", "bb trumpet", "trompeta en si bemol", "trompeta sib"], soundTokens: ["trumpet.bflat", "trumpet.bb"], preferredPrograms: [57], compatiblePrograms: [57, 60], playableRange: [54, 82], comfortableRange: [58, 78], transposition: fixed(-2) },
  { id: "horn-f", label: "Trompa en Fa", aliases: ["horn in f", "french horn", "trompa en fa", "corno frances"], soundTokens: ["horn.f", "french-horn"], preferredPrograms: [61], compatiblePrograms: [61, 62], playableRange: [34, 77], comfortableRange: [41, 72], transposition: fixed(-7) },
  { id: "piccolo", label: "Piccolo", aliases: ["piccolo", "flautin"], soundTokens: ["piccolo"], preferredPrograms: [73], compatiblePrograms: [73], playableRange: [74, 108], comfortableRange: [74, 101], transposition: fixed(12, [12, 0]) },
  { id: "double-bass", label: "Contrabajo", aliases: ["double bass", "contrabass", "contrabajo"], soundTokens: ["strings.contrabass", "strings.double-bass"], preferredPrograms: [44], compatiblePrograms: [44, 45, 46, 49, 50, 51], playableRange: [28, 67], comfortableRange: [31, 62], transposition: { preferredTotals: [-12], acceptedTotals: [-12, 0], required: false } },
  { id: "bass-guitar", label: "Bajo", aliases: ["bass guitar", "electric bass", "bajo electrico", "bajo acustico"], soundTokens: ["guitar.bass", "bass.guitar"], preferredPrograms: range(33, 40), compatiblePrograms: range(33, 40), playableRange: [28, 72], comfortableRange: [28, 67], transposition: { preferredTotals: [-12], acceptedTotals: [-12, 0], required: false } },
  { id: "guitar", label: "Guitarra", aliases: ["classical guitar", "acoustic guitar", "electric guitar", "guitarra clasica", "guitarra acustica", "guitarra electrica", "guitar", "guitarra"], soundTokens: ["guitar"], preferredPrograms: range(25, 32), compatiblePrograms: range(25, 32), playableRange: [40, 96], comfortableRange: [40, 88], transposition: { preferredTotals: [-12], acceptedTotals: [-12, 0], required: false } },
  { id: "violin", label: "Violin", aliases: ["violin", "violin"], soundTokens: ["strings.violin"], preferredPrograms: [41], compatiblePrograms: [41, 45, 46, 49, 50, 51], playableRange: [55, 103], comfortableRange: [55, 96], transposition: neutral() },
  { id: "viola", label: "Viola", aliases: ["viola"], soundTokens: ["strings.viola"], preferredPrograms: [42], compatiblePrograms: [42, 45, 46, 49, 50, 51], playableRange: [48, 91], comfortableRange: [48, 84], transposition: neutral() },
  { id: "cello", label: "Violonchelo", aliases: ["violoncello", "violonchelo", "cello"], soundTokens: ["strings.cello"], preferredPrograms: [43], compatiblePrograms: [43, 45, 46, 49, 50, 51], playableRange: [36, 84], comfortableRange: [36, 76], transposition: neutral() },
  { id: "flute", label: "Flauta", aliases: ["concert flute", "flauta traversa", "flute", "flauta"], soundTokens: ["flutes.flute", "wind.flute"], preferredPrograms: [74], compatiblePrograms: [74], playableRange: [60, 96], comfortableRange: [60, 91], transposition: neutral() },
  { id: "oboe", label: "Oboe", aliases: ["oboe"], soundTokens: ["oboe"], preferredPrograms: [69], compatiblePrograms: [69], playableRange: [58, 91], comfortableRange: [58, 84], transposition: neutral() },
  { id: "bassoon", label: "Fagot", aliases: ["bassoon", "fagot"], soundTokens: ["bassoon"], preferredPrograms: [71], compatiblePrograms: [71], playableRange: [34, 75], comfortableRange: [36, 70], transposition: neutral() },
  { id: "clarinet", label: "Clarinete", aliases: ["clarinet", "clarinete"], soundTokens: ["clarinet"], preferredPrograms: [72], compatiblePrograms: [72], playableRange: [50, 94], comfortableRange: [53, 88], transposition: { preferredTotals: [0], acceptedTotals: [0, -2, -3, -14], required: false } },
  { id: "trumpet", label: "Trompeta", aliases: ["trumpet", "trompeta"], soundTokens: ["trumpet"], preferredPrograms: [57], compatiblePrograms: [57, 60], playableRange: [54, 82], comfortableRange: [58, 78], transposition: { preferredTotals: [0], acceptedTotals: [0, -2], required: false } },
  { id: "trombone", label: "Trombon", aliases: ["trombone", "trombon"], soundTokens: ["trombone"], preferredPrograms: [58], compatiblePrograms: [58, 60, 62], playableRange: [40, 72], comfortableRange: [43, 67], transposition: neutral() },
  { id: "tuba", label: "Tuba", aliases: ["tuba"], soundTokens: ["tuba"], preferredPrograms: [59], compatiblePrograms: [59, 62], playableRange: [28, 65], comfortableRange: [31, 58], transposition: neutral() },
  { id: "harp", label: "Arpa", aliases: ["orchestral harp", "harp", "arpa"], soundTokens: ["harp"], preferredPrograms: [47], compatiblePrograms: [47], playableRange: [24, 103], comfortableRange: [36, 96], transposition: neutral() },
  { id: "electric-piano", label: "Piano electrico", aliases: ["electric piano", "rhodes", "wurlitzer", "piano electrico"], soundTokens: ["keyboard.piano.electric", "piano.electric"], preferredPrograms: [5, 6], compatiblePrograms: [5, 6, ...range(1, 8)], playableRange: [28, 103], comfortableRange: [36, 96], transposition: neutral() },
  { id: "organ", label: "Organo", aliases: ["organ", "organo", "hammond"], soundTokens: ["keyboard.organ", "organ"], preferredPrograms: range(17, 21), compatiblePrograms: range(17, 22), playableRange: [24, 96], comfortableRange: [36, 91], transposition: neutral() },
  { id: "piano", label: "Piano", aliases: ["grand piano", "acoustic piano", "pianoforte", "piano"], soundTokens: ["keyboard.piano", "piano"], preferredPrograms: range(1, 8), compatiblePrograms: range(1, 8), playableRange: [21, 108], comfortableRange: [28, 103], transposition: neutral() },
  { id: "vibraphone", label: "Vibrafono", aliases: ["vibraphone", "vibrafono", "vibes"], soundTokens: ["pitched-percussion.vibraphone", "mallet.vibraphone", "vibraphone"], preferredPrograms: [12], compatiblePrograms: [12, 13, 14], playableRange: [53, 89], comfortableRange: [53, 89], transposition: neutral() },
  { id: "marimba", label: "Marimba", aliases: ["marimba"], soundTokens: ["pitched-percussion.marimba", "mallet.marimba", "marimba"], preferredPrograms: [13], compatiblePrograms: [13, 12, 14], playableRange: [36, 96], comfortableRange: [45, 96], transposition: neutral() },
  { id: "xylophone", label: "Xilofono", aliases: ["xylophone", "xilofono"], soundTokens: ["pitched-percussion.xylophone", "mallet.xylophone", "xylophone"], preferredPrograms: [14], compatiblePrograms: [14, 13], playableRange: [65, 108], comfortableRange: [65, 103], transposition: { preferredTotals: [12], acceptedTotals: [12, 0], required: false } },
  { id: "glockenspiel", label: "Glockenspiel", aliases: ["glockenspiel", "lira", "campanologo"], soundTokens: ["pitched-percussion.glockenspiel", "mallet.glockenspiel", "glockenspiel"], preferredPrograms: [10], compatiblePrograms: [10, 11], playableRange: [79, 108], comfortableRange: [79, 108], transposition: { preferredTotals: [24], acceptedTotals: [24, 12, 0], required: false } },
  { id: "timpani", label: "Timbales", aliases: ["timpani", "timbales"], soundTokens: ["drum.timpani", "pitched-percussion.timpani", "timpani"], preferredPrograms: [48], compatiblePrograms: [48], playableRange: [38, 60], comfortableRange: [40, 57], transposition: neutral() },
  { id: "voice", label: "Voz", aliases: ["soprano voice", "alto voice", "tenor voice", "bass voice", "choir", "voice", "coro", "voz"], soundTokens: ["voice", "choir"], preferredPrograms: [53, 54, 55], compatiblePrograms: [53, 54, 55], playableRange: [36, 88], comfortableRange: [43, 81], transposition: neutral() },
  { id: "percussion", label: "Percusion", aliases: ["drum set", "drum kit", "percussion", "bateria", "percusion"], soundTokens: ["percussion", "drum"], preferredPrograms: [], compatiblePrograms: [], transposition: neutral(), percussion: true },
];

export function normalizeInstrumentText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function identifyCanonicalInstrument(
  name: string,
  instrument: string,
  instrumentSound: string | null,
) {
  const searchableName = normalizeInstrumentText(name + " " + instrument);
  const searchableSound = normalizeInstrumentText(instrumentSound ?? "");
  let best: { profile: CanonicalInstrumentProfile; score: number } | null = null;

  const isPitchedPercussionSound = searchableSound.includes("pitched percussion");

  for (const profile of canonicalInstruments) {
    if (profile.percussion && isPitchedPercussionSound) continue;
    let score = 0;
    for (const token of profile.soundTokens) {
      const normalized = normalizeInstrumentText(token);
      if (normalized && searchableSound.includes(normalized)) score = Math.max(score, 1000 + normalized.length);
    }
    for (const alias of profile.aliases) {
      const normalized = normalizeInstrumentText(alias);
      if (normalized && searchableName.includes(normalized)) score = Math.max(score, normalized.length);
    }
    if (score && (!best || score > best.score)) best = { profile, score };
  }

  return best?.profile ?? null;
}
