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
  bass: "Contrabajo",
  electricBass: "Bajo eléctrico",
  drums: "Batería",
  flute: "Flauta",
  clarinet: "Clarinete",
  notes: "Notas",
};
export type Kind = keyof typeof captions;
export const practicePrograms = {
  guitar: 24,
  electricGuitar: 27,
  electricBass: 33,
  piano: 0,
  violin: 40,
  viola: 41,
  cello: 42,
  flute: 73,
  clarinet: 71,
} as const;
export type PracticeInstrument = keyof typeof practicePrograms;

export function keyboardTimbreLabel(track: Track): string | null {
  if (track.percussion || family(track) !== "piano") return null;
  if (track.practiceInstrument === "piano") return "Piano de cola";
  const n = clean(track.name);
  const p = track.program;
  if (/rhodes|wurlitzer|electric\s*piano|piano\s*electrico/.test(n) || p === 4 || p === 5) {
    return /rhodes/.test(n) ? "Piano eléctrico (Rhodes)" : "Piano eléctrico";
  }
  if (/sintetizador|synth|pad|lead/.test(n) || (p >= 80 && p <= 95)) return "Sintetizador";
  if (p === 6 || p === 7) return "Clave / Clavicordio";
  if (p >= 0 && p <= 3) return "Piano de cola";
  return "Teclado";
}

export function family(track: Track): Kind {
  if (track.percussion) return "drums";
  if (track.practiceInstrument) return track.practiceInstrument;
  const n = clean(track.name);
  if (/bateria|drum|percusion|percussion/.test(n)) return "drums";
  if (/contrabajo|double\s*bass|kontrabass|upright/.test(n)) return "bass";
  if (/bajo\s*electrico|electric\s*bass|bass\s*guitar|808|sub[\s-]*bajo|bajo/.test(n)) return "electricBass";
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
  if (p === 32 || p === 43) return "bass";
  if (p >= 33 && p <= 39) return "electricBass";
  if (p >= 80 && p <= 95) return "piano";
  if (p <= 7) return "piano";
  if (p >= 26 && p <= 31) return "electricGuitar";
  if (p >= 24 && p <= 25) return "guitar";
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
