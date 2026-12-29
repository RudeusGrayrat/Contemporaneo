import { useEffect, useId, useRef, useState } from "react";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import type { PlayerTrack } from "../player/AlphaTabPlayerController";
import { clean } from "./instrumentFamily";
import styles from "./partPicker.module.css";

export function partName(track: PlayerTrack, tracks: PlayerTrack[]) {
  const name = track.name.replace(/\u00a0/g, " ").replace(/^Violin\b/, "Violín")
    .replace("Guitarra clasica", "Guitarra clásica").replace("Clarinete en Si bemol", "Clarinete en Si♭");
  const matches = tracks.filter(t => clean(t.name) === clean(track.name));
  return matches.length > 1 ? name + " " + (matches.findIndex(t => t.index === track.index) + 1) : name;
}

export default function PartPicker({ tracks, onSelect }: {
  tracks: PlayerTrack[];
  onSelect: (indices: number[]) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const visible = tracks.filter(track => track.visible);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);

  if (tracks.length < 2) return null;
  return (
    <div className={styles.picker} ref={root} onKeyDown={event => {
      if (event.key === "Escape" && open) {
        event.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      <button type="button" ref={trigger} aria-controls={open ? id : undefined} aria-expanded={open}
        aria-label={"Elegir partes, " + visible.length + " de " + tracks.length + " visibles"}
        className={styles.trigger} onClick={() => setOpen(!open)}>
        Partes <span>{visible.length}/{tracks.length}</span><KeyboardArrowDownRoundedIcon fontSize="small" />
      </button>
      {open && <div id={id} className={styles.menu} role="group" aria-label="Partes visibles">
        <div className={styles.title}>Partes visibles
          <button type="button" disabled={visible.length === tracks.length} onClick={() => onSelect(tracks.map(t => t.index))}>Todas</button>
        </div>
        {tracks.map(track => {
          const name = partName(track, tracks);
          const only = visible.length === 1 && track.visible;
          return (
            <div className={styles.entry} key={track.index}>
              <label>
                <input type="checkbox" checked={track.visible} disabled={only}
                  onChange={() => onSelect(tracks.filter(t => t.index === track.index ? !t.visible : t.visible).map(t => t.index))} />
                {name}
              </label>
              <button type="button" aria-label={"Ver solo " + name} disabled={only} onClick={() => onSelect([track.index])}>Solo</button>
            </div>
          );
        })}
      </div>}
    </div>
  );
}
