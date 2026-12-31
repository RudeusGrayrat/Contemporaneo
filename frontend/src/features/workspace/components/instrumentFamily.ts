import type { PlayerTrack as Track } from "../player/AlphaTabPlayerController";

export const clean = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export const captions = {
  piano: "Piano",
  guitar: "Guitarra",
  electricGuitar: "Guitarra eléctrica",
  violin: "Violín",
  viola: "Viola",
  cello: "Violonchelo",
  bass: "Bajo",
  flute: "Flauta",
  clarinet: "Clarinete",
  notes: "Notas",
};
export type Kind = keyof typeof captions;
export const practicePrograms = {
  guitar: 24, electricGuitar: 27, piano: 0, violin: 40, viola: 41, cello: 42, flute: 73, clarinet: 71,
} as const;
export type PracticeInstrument = keyof typeof practicePrograms;

export function family(track: Track): Kind {
  // Percussion uses MIDI program numbers for drum kits, not pitched GM instruments.
  // Until a dedicated drum visualization exists, avoid depicting it as a piano.
  if (track.percussion) return "notes";
  if (track.practiceInstrument) return track.practiceInstrument;
  const n = clean(track.name);
  if (/contrabajo|double bass|kontrabass/.test(n)) return "bass";
  if (/violonchelo|cello/.test(n)) return "cello";
  if (/violin/.test(n)) return "violin";
  if (/viola/.test(n)) return "viola";
  if (/clarinet/.test(n)) return "clarinet";
  if (/flauta dulce|recorder|piccolo|flautin/.test(n)) return "notes";
  if (/flute|flauta/.test(n)) return "flute";
  if (/electric\s*guitar|guitarra\s*electrica|overdriv|distortion|distorsion|jazz\s*guitar|clean\s*guitar|muted\s*guitar/.test(n)) return "electricGuitar";
  if (/guitar|guitarra/.test(n)) return "guitar";
  if (/piano|teclado/.test(n)) return "piano";
  const p = track.program;
  if (p === 43) return "bass";
  if (p >= 80 && p <= 95) return "piano";
  if (p <= 7) return "piano";
  if (p >= 26 && p <= 31) return "electricGuitar";
  if (p >= 24 && p <= 25) return "guitar";
  if (p >= 32 && p <= 39) return "bass";
  return (
    (
      {
        40: "violin",
        41: "viola",
        42: "cello",
        71: "clarinet",
        73: "flute",
      } as Record<number, Kind>
    )[p] ?? "notes"
  );
}
