import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import KeyboardArrowUpRoundedIcon from "@mui/icons-material/KeyboardArrowUpRounded";
import PushPinOutlinedIcon from "@mui/icons-material/PushPinOutlined";
import PushPinRoundedIcon from "@mui/icons-material/PushPinRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
import LoopRoundedIcon from "@mui/icons-material/LoopRounded";
import StopRoundedIcon from "@mui/icons-material/StopRounded";
import SkipPreviousRoundedIcon from "@mui/icons-material/SkipPreviousRounded";
import Replay5RoundedIcon from "@mui/icons-material/Replay5Rounded";
import Forward5RoundedIcon from "@mui/icons-material/Forward5Rounded";
import VolumeOffRoundedIcon from "@mui/icons-material/VolumeOffRounded";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import type { useAlphaTabPlayer } from "../player/useAlphaTabPlayer";
import type { PlaybackManifest } from "../types";
import { MAX_MASTER_VOLUME } from "../player/AlphaTabPlayerController";
import styles from "./playback.module.css";

function formatTime(milliseconds: number) {
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) return "0:00";
  const seconds = Math.floor(milliseconds / 1000);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

type Props = Pick<ReturnType<typeof useAlphaTabPlayer>, "snapshot" | "actions"> & {
  manifest: PlaybackManifest;
};

type Panel = "tempo" | "volume";
const pinKey = "contemporaneo.player.pinned";

function SoundControl({ name, label, active, open, onOpen, onToggle, icon, children }: {
  name: Panel;
  label: string;
  active: boolean;
  open: boolean;
  onOpen: (panel: Panel | null) => void;
  onToggle: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) onOpen(null);
    };
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      trigger.current?.focus();
      onOpen(null);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape, true);
    return () => {
      window.clearTimeout(timer.current);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape, true);
    };
  }, [open, onOpen]);

  return (
    <div ref={root} className={styles[name]}
      onPointerEnter={event => {
        if (event.pointerType !== "mouse") return;
        window.clearTimeout(timer.current);
        onOpen(name);
      }}
      onPointerLeave={event => {
        if (event.pointerType !== "mouse" || event.buttons || !open) return;
        timer.current = window.setTimeout(() => {
          if (!root.current?.matches(":hover") && !root.current?.querySelector(":focus-visible")) onOpen(null);
        }, 260);
      }}
    >
      <button type="button" ref={trigger} className={styles.trigger} data-tooltip="off"
        aria-expanded={open} aria-controls={open ? id : undefined} aria-label={label} aria-pressed={active}
        onFocus={e => { if (e.currentTarget.matches(":focus-visible")) onOpen(name); }}
        onPointerDown={e => { touch.current = e.pointerType !== "mouse"; }}
        onKeyDown={e => {
          touch.current = false;
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            onOpen(name);
          }
        }}
        onClick={() => {
          if (!touch.current || open) onToggle();
          onOpen(name);
        }}
      >{icon}</button>
      {open && <div id={id} className={styles.panel} role="group" aria-label={name === "volume" ? "Volumen maestro" : "Tempo y metrónomo"}>
        {children}
      </div>}
    </div>
  );
}

export default function PlaybackBar({ manifest, snapshot, actions }: Props) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [compact, setCompact] = useState(false);
  const [pinned, setPinned] = useState(() => {
    try { return window.localStorage.getItem(pinKey) === "true"; }
    catch { return false; }
  });
  const bar = useRef<HTMLElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const idle = useRef<number | undefined>(undefined);
  const hoverTimer = useRef<number | undefined>(undefined);
  const cancelExpand = useCallback(() => {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = undefined;
  }, []);
  useEffect(() => cancelExpand, [cancelExpand]);
  const cancelIdle = useCallback(() => window.clearTimeout(idle.current), []);
  const scheduleIdle = useCallback(() => {
    cancelIdle();
    if (pinned || compact || panel) return;
    idle.current = window.setTimeout(() => {
      if (!bar.current?.querySelector(":focus-visible, [aria-expanded=true]")) setCompact(true);
    }, 3000);
  }, [cancelIdle, compact, panel, pinned]);

  function togglePin() {
    cancelIdle();
    setPinned(!pinned);
    try { window.localStorage.setItem(pinKey, String(!pinned)); }
    catch { /* La preferencia sigue activa aunque el navegador bloquee el almacenamiento. */ }
  }

  useEffect(() => {
    if (pinned || compact || panel) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !bar.current?.contains(event.target)) setCompact(true);
    }
    if (!bar.current?.matches(":hover")) scheduleIdle();
    document.addEventListener("pointerdown", outside);
    return () => {
      cancelIdle();
      document.removeEventListener("pointerdown", outside);
    };
  }, [cancelIdle, compact, panel, pinned, scheduleIdle]);

  const lastVolume = useRef(1);
  const muted = snapshot.masterVolume === 0;
  const percent = Math.round(snapshot.masterVolume * 100);
  useEffect(() => {
    if (snapshot.masterVolume > 0) lastVolume.current = snapshot.masterVolume;
  }, [snapshot.masterVolume]);
  const toggleMute = () => actions.setMasterVolume(muted ? lastVolume.current : 0);
  const { work, edition } = manifest;
  const { isPlayerReady: ready, isPlaying, positionMs, durationMs, playbackSpeed } = snapshot;
  const tempo = (snapshot.tracks.length ? snapshot.tempo : work.tempo) || work.tempo || 120;
  const currentTempo = Math.round(tempo * playbackSpeed);
  const adjustTempo = (step: number) => actions.setPlaybackSpeed(playbackSpeed + step / tempo);
  const cover = /guitarra/i.test(edition.instrument) ? "/estudio-guitarra.webp"
    : /piano/i.test(edition.instrument) ? "/tocando_piano.jpeg"
    : work.slug === "aurora-de-cristal" ? "/hero-movil-600.webp" : "/imagenPartitura.jpeg";
  const speeds = [0.5, 0.75, 1, 1.25, 1.5];
  const speedSelect = (
    <select aria-label="Velocidad" value={playbackSpeed} onChange={e => actions.setPlaybackSpeed(Number(e.target.value))}>
      {!speeds.includes(playbackSpeed) && <option value={playbackSpeed}>{playbackSpeed.toFixed(2).replace(".", ",")}×</option>}
      {speeds.map(speed => <option key={speed} value={speed}>{String(speed).replace(".", ",")}×</option>)}
    </select>
  );

  return (
    <div className={styles.dock} data-pinned={pinned}>
    <section ref={bar} aria-label="Controles de reproducción" className={styles.bar} data-compact={compact}
      onPointerEnter={event => { if (event.pointerType === "mouse") cancelIdle(); }}
      onPointerMove={event => {
        if (compact && event.pointerType === "mouse" && !event.buttons && hoverTimer.current === undefined) {
          hoverTimer.current = window.setTimeout(() => {
            hoverTimer.current = undefined;
            setCompact(false);
          }, 200);
        }
      }}
      onPointerDown={cancelExpand}
      onPointerLeave={event => {
        cancelExpand();
        if (event.pointerType === "mouse") scheduleIdle();
      }}
      onPointerUp={event => { if (event.pointerType !== "mouse") scheduleIdle(); }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget) && !event.currentTarget.matches(":hover")) scheduleIdle();
      }}
      onKeyDown={event => {
        if (event.key === "Escape" && !compact && !pinned) {
          event.stopPropagation();
          setCompact(true);
          play.current?.focus();
        }
      }}
    >
      {compact && <>
        <span className={styles.time}>{formatTime(positionMs)}</span>
        <button type="button" className={styles.expand} aria-label="Mostrar reproductor"
          onClick={() => { cancelExpand(); setCompact(false); play.current?.focus(); }}>
          <KeyboardArrowUpRoundedIcon />
        </button>
      </>}
      <div className={styles.work}>
        <Image src={cover} width={52} height={52} alt="" />
        <div>
          <strong>{work.title}</strong>
          <span>{ready ? work.composer : snapshot.error ? "Audio no disponible" : "Preparando audio…"}</span>
        </div>
      </div>
      <div className={styles.controls}>
        <button type="button" aria-label="Volver al inicio" title="Volver al inicio" disabled={!ready} onClick={actions.restart}><SkipPreviousRoundedIcon /></button>
        <button type="button" className={styles.jump} aria-label="Retroceder 5 segundos" title="Retroceder 5 segundos" disabled={!ready} onClick={() => actions.seek(positionMs - 5000)}><Replay5RoundedIcon /></button>
        <button ref={play} type="button" className={styles.play} aria-label={isPlaying ? "Pausar" : "Reproducir"} disabled={!ready} onClick={actions.playPause}>
          {isPlaying ? <PauseRoundedIcon /> : <PlayArrowRoundedIcon />}
        </button>
        <button type="button" className={styles.jump} aria-label="Avanzar 5 segundos" title="Avanzar 5 segundos" disabled={!ready} onClick={() => actions.seek(positionMs + 5000)}><Forward5RoundedIcon /></button>
        <button type="button" aria-label="Repetir" title="Repetir" aria-pressed={snapshot.looping} disabled={!ready} onClick={actions.toggleLooping}><LoopRoundedIcon /></button>
      </div>
      <div className={styles.timeline}>
        <span>{formatTime(positionMs)}</span>
        <input type="range" aria-label="Posición de reproducción" aria-valuetext={formatTime(positionMs) + " de " + formatTime(durationMs)}
          min="0" max={Math.max(durationMs, 1)} step="50" value={Math.min(positionMs, Math.max(durationMs, 1))}
          disabled={!ready} onChange={event => actions.seek(Number(event.target.value))}
          style={{ backgroundSize: (durationMs ? positionMs / durationMs * 100 : 0) + "% 4px, 100% 4px" }} />
        <span>{formatTime(durationMs)}</span>
      </div>
      <SoundControl name="tempo" label={snapshot.metronomeEnabled ? "Desactivar metrónomo" : "Activar metrónomo"}
        open={panel === "tempo"} onOpen={setPanel} active={snapshot.metronomeEnabled} onToggle={actions.toggleMetronome}
        icon={<>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 7l4 14H4L9 3h4l.4 1.5M11 17l9-14m-4 3 3 2M8 17h7"/>
          </svg>
          <span>{currentTempo} <small>BPM</small></span>
        </>}>
        <button className={styles.switch} type="button" role="switch" aria-checked={snapshot.metronomeEnabled} onClick={actions.toggleMetronome}>Metrónomo</button>
        <div className={styles.stepper}>
          <button type="button" aria-label="Bajar un BPM" disabled={playbackSpeed <= 0.5} onClick={() => adjustTempo(-1)}><RemoveRoundedIcon fontSize="small" /></button>
          <strong>{currentTempo} BPM</strong>
          <button type="button" aria-label="Subir un BPM" disabled={playbackSpeed >= 1.5} onClick={() => adjustTempo(1)}><AddRoundedIcon fontSize="small" /></button>
        </div>
        <label className={styles.mobileSpeed}>Velocidad {speedSelect}</label>
        <label className={styles.level}>Pulso
          <input aria-label="Volumen del metrónomo" type="range" min="0" max="3" step="0.05" value={snapshot.metronomeEnabled ? snapshot.metronomeVolume : 0}
            onChange={event => actions.setMetronomeVolume(Number(event.target.value))} />
        </label>
        <button className={styles.switch} type="button" role="switch" aria-checked={snapshot.countInEnabled} onClick={actions.toggleCountIn} title="Un compás antes de la primera nota">Cuenta previa · 1 compás</button>
        <button type="button" className={styles.stop} onClick={actions.stop} disabled={!ready}>
          <StopRoundedIcon fontSize="small" />Detener reproducción
        </button>
      </SoundControl>
      <div className={styles.speed}>{speedSelect}</div>
      <SoundControl name="volume" label={muted ? "Activar sonido" : "Silenciar"} active={muted}
        open={panel === "volume"} onOpen={setPanel} onToggle={toggleMute}
        icon={muted ? <VolumeOffRoundedIcon fontSize="small" /> : <VolumeUpRoundedIcon fontSize="small" />}>
        <div className={styles.level}>
          <strong>{percent > 100 ? "Amplificado" : "Volumen"}</strong>
          <output>{percent} %</output>
        </div>
        <div className={styles.level}>
          <button type="button" onClick={toggleMute} aria-label={muted ? "Restaurar volumen" : "Silenciar volumen"}>
            {muted ? <VolumeOffRoundedIcon fontSize="small" /> : <VolumeUpRoundedIcon fontSize="small" />}
          </button>
          <input type="range" aria-label="Volumen maestro" aria-valuetext={percent + " %"} min={0} max={MAX_MASTER_VOLUME} step={0.05}
            value={snapshot.masterVolume} onChange={event => actions.setMasterVolume(Number(event.target.value))} />
        </div>
      </SoundControl>
      {!compact && <button type="button" className={styles.pin} aria-pressed={pinned}
        aria-label={pinned ? "Desfijar reproductor" : "Fijar reproductor"} onClick={togglePin}>
        {pinned ? <PushPinRoundedIcon fontSize="small" /> : <PushPinOutlinedIcon fontSize="small" />}
      </button>}
    </section>
    </div>
  );
}
