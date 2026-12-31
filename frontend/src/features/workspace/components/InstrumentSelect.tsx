import { captions, family, practicePrograms, type PracticeInstrument } from "./instrumentFamily";
import type { PlayerTrack } from "../player/AlphaTabPlayerController";

export type ChangeInstrument = (index: number, kind: PracticeInstrument | null) => void;

export default function InstrumentSelect({ track, onChange, disabled }: {
  track: PlayerTrack;
  onChange: ChangeInstrument;
  disabled: boolean;
}) {
  if (track.percussion) return <span className="text-xs">Percusión</span>;
  const original = family({ ...track, practiceInstrument: null });
  return (
    <select
      className="max-w-44 cursor-pointer appearance-none whitespace-nowrap rounded-full border border-[#e4cbb9] bg-[#fff6ec] pl-3 pr-8 py-1 text-xs font-semibold text-[#7d371c] focus-visible:outline-2 disabled:opacity-60"
      aria-label={"Cambiar sonido y guía de " + track.name}
      title="Cambia el sonido y la guía de esta pista. La partitura conserva las notas originales."
      value={track.practiceInstrument ?? ""}
      disabled={disabled}
      onChange={event => onChange(track.index, (event.target.value || null) as PracticeInstrument | null)}
    >
      <option value="">Sonido original</option>
      {(Object.keys(practicePrograms) as PracticeInstrument[]).filter(kind => kind !== original).map(kind => (
        <option key={kind} value={kind}>{captions[kind]}</option>
      ))}
    </select>
  );
}
