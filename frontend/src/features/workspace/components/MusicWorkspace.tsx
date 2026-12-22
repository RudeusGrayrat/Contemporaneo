"use client";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import FilterCenterFocusRoundedIcon from "@mui/icons-material/FilterCenterFocusRounded";
import KeyboardArrowLeftRoundedIcon from "@mui/icons-material/KeyboardArrowLeftRounded";
import KeyboardArrowRightRoundedIcon from "@mui/icons-material/KeyboardArrowRightRounded";
import FullscreenRoundedIcon from "@mui/icons-material/FullscreenRounded";
import FullscreenExitRoundedIcon from "@mui/icons-material/FullscreenExitRounded";
import GraphicEqRoundedIcon from "@mui/icons-material/GraphicEqRounded";
import HeadphonesRoundedIcon from "@mui/icons-material/HeadphonesRounded";
import LibraryMusicRoundedIcon from "@mui/icons-material/LibraryMusicRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import LoopRoundedIcon from "@mui/icons-material/LoopRounded";
import MusicNoteRoundedIcon from "@mui/icons-material/MusicNoteRounded";
import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import SpeedRoundedIcon from "@mui/icons-material/SpeedRounded";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import StopRoundedIcon from "@mui/icons-material/StopRounded";
import TimerOutlinedIcon from "@mui/icons-material/TimerOutlined";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import VolumeOffRoundedIcon from "@mui/icons-material/VolumeOffRounded";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import ZoomInRoundedIcon from "@mui/icons-material/ZoomInRounded";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { NotationMode, PlayerTrack } from "../player/AlphaTabPlayerController";
import { useAlphaTabPlayer } from "../player/useAlphaTabPlayer";
import type { PlaybackManifest } from "../types";
import BeginnerVisualGuide from "./BeginnerVisualGuide";
import MasterVolume from "./MasterVolume";
import StudyPanel from "./StudyPanel";

type PlayerUiMode = "easy" | "pro";

function readPlayerModeCookie(): PlayerUiMode | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)contemporaneo_player_mode=(easy|pro)(?:;|$)/);
  return match ? (match[1] as PlayerUiMode) : null;
}

function writePlayerModeCookie(mode: PlayerUiMode) {
  if (typeof document === "undefined") return;
  document.cookie = `contemporaneo_player_mode=${mode}; path=/; max-age=31536000; samesite=lax`;
}

function formatTime(milliseconds: number) {
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) return "0:00";
  const seconds = Math.floor(milliseconds / 1000);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function ToolButton({
  active = false,
  disabled = false,
  label,
  onClick,
  children,
  compact = false,
}: {
  active?: boolean;
  disabled?: boolean;
  label: string;
  onClick: () => void;
  children: ReactNode;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={
        "grid shrink-0 place-items-center rounded-md border transition disabled:cursor-not-allowed disabled:opacity-35 " +
        (compact ? "h-11 w-11 " : "h-11 w-11 ") +
        (active
          ? "border-[#983d1d] bg-[#983d1d] text-white"
          : "border-[#e4d8d0] bg-[#fffdfb] text-[#49362f] hover:border-[#ad674d] hover:text-[#8d3f21]")
      }
    >
      {children}
    </button>
  );
}

function ControlSelect({
  label,
  value,
  onChange,
  children,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className="block min-w-[160px]">
      <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-[#806d64]">
        {label}
      </span>
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-md border border-[#e2d6ce] bg-[#fffdfb] px-3 text-sm font-semibold text-[#392923] outline-none transition focus:border-[#9a5032] disabled:opacity-55"
      >
        {children}
      </select>
    </label>
  );
}

function TrackRow({
  track,
  hasSolo,
  onVisible,
  onOnly,
  onMute,
  onSolo,
  onVolume,
}: {
  track: PlayerTrack;
  hasSolo: boolean;
  onVisible: () => void;
  onOnly: () => void;
  onMute: () => void;
  onSolo: () => void;
  onVolume: (value: number) => void;
}) {
  return (
    <article data-active={hasSolo ? track.solo : track.visible && !track.muted} className={"border-b border-[#eadfd8] px-4 py-4 transition-[opacity,filter,background-color] duration-200 " + (track.visible ? "bg-[#fffdfb]" : "bg-[#f8f4f0]")}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <strong className="block text-sm leading-5 text-[#281d19] [overflow-wrap:anywhere]">{track.name.replace(/\u00a0/g, " ")}</strong>
              <span className="mt-0.5 block text-xs text-[#7a6860]">
                {track.instrument}{track.supportsTablature ? " · tablatura" : ""}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button type="button" onClick={onOnly} aria-label={"Mostrar solo la partitura de " + track.name} title="Mostrar solo esta partitura" className="grid h-11 w-11 place-items-center rounded-lg text-[#8b7367] transition hover:bg-[#f4e7de] hover:text-[#8d3f21] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a34b2b]">
                <FilterCenterFocusRoundedIcon sx={{ fontSize: 18 }} />
              </button>
              <button type="button" onClick={onVisible} aria-pressed={track.visible} aria-label={(track.visible ? "Ocultar partitura de " : "Mostrar partitura de ") + track.name} title={track.visible ? "Ocultar partitura" : "Mostrar partitura"} className={"grid h-11 w-11 place-items-center rounded-lg border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a34b2b] " + (track.visible ? "border-[#e9d7cc] bg-[#f9eee7] text-[#9a4525]" : "border-transparent text-[#9c8b82] hover:bg-white")}>
                {track.visible ? <VisibilityRoundedIcon sx={{ fontSize: 19 }} /> : <VisibilityOffRoundedIcon sx={{ fontSize: 19 }} />}
              </button>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button type="button" onClick={onMute} aria-label={(track.muted || track.volume === 0 ? "Activar sonido de " : "Silenciar ") + track.name} aria-pressed={track.muted || track.volume === 0} title={track.muted || track.volume === 0 ? "Activar sonido" : "Silenciar"} className={"grid h-11 w-11 shrink-0 place-items-center rounded-lg transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a34b2b] " + (track.muted || track.volume === 0 ? "bg-[#33241e] text-white" : "text-[#896d5f] hover:bg-[#f4e7de] hover:text-[#8d3f21]")}>
              {track.muted || track.volume === 0 ? <VolumeOffRoundedIcon sx={{ fontSize: 19 }} /> : <VolumeUpRoundedIcon sx={{ fontSize: 19 }} />}
            </button>
            <input
              aria-label={"Volumen de " + track.name}
              type="range"
              min="0"
              max="1.5"
              step="0.05"
              value={track.volume}
              aria-valuetext={Math.round(track.volume * 100) + "%"}
              title={Math.round(track.volume * 100) + "%"}
              onChange={(event) => onVolume(Number(event.target.value))}
              className="h-11 min-w-0 flex-1 accent-[#9a4525]"
            />
            <span className="w-9 text-right text-[10px] font-semibold tabular-nums text-[#8a7469]">{Math.round(track.volume * 100)}%</span>
            <button
              type="button"
              onClick={onSolo}
              aria-label={(track.solo ? "Desactivar solo de " : "Escuchar solo ") + track.name}
              aria-pressed={track.solo}
              title={track.solo ? "Restaurar mezcla anterior" : "Escuchar solo este instrumento"}
              className={
                "grid h-11 w-11 shrink-0 place-items-center rounded-lg border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a34b2b] " +
                (track.solo
                  ? "border-[#9a4525] bg-[#9a4525] text-white"
                  : "border-[#eadbd1] bg-white text-[#8b6f60] hover:border-[#c89179] hover:text-[#8d3f21]")
              }
            >
              <HeadphonesRoundedIcon sx={{ fontSize: 19 }} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function WorkspacePlayer({
  manifest,
  editionLoading,
  onEditionChange,
}: {
  manifest: PlaybackManifest;
  editionLoading: boolean;
  onEditionChange: (editionId: string) => void;
}) {
  const { containerRef, scrollRef, snapshot, actions } = useAlphaTabPlayer(
    manifest.source.url,
    manifest.work.title,
    manifest.work.composer,
  );
  const [playerMode, setPlayerMode] = useState<PlayerUiMode>(() => {
    const fromCookie = readPlayerModeCookie();
    if (fromCookie) return fromCookie;
    return manifest.viewer.experienceLevel === "professional" ? "pro" : "easy";
  });
  const router = useRouter();
  const [showTools,setShowTools]=useState(false);
  const toolsButton=useRef<HTMLButtonElement>(null);
  const [tracksPanelOpen, setTracksPanelOpen] = useState(true);
  const [toolsPanelOpen, setToolsPanelOpen] = useState(false);
  const [compactWorkspace, setCompactWorkspace] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenControlsVisible, setFullscreenControlsVisible] = useState(true);
  const [fullscreenError, setFullscreenError] = useState("");
  const scoreStageRef = useRef<HTMLElement>(null);
  const tracksPanelButton = useRef<HTMLButtonElement>(null);
  const toolsPanelButton = useRef<HTMLButtonElement>(null);
  const fullscreenButtonRef = useRef<HTMLButtonElement>(null);
  const fullscreenControlsRef = useRef<HTMLDivElement>(null);
  const hideControlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1023px)");
    const syncPanels = () => {
      setCompactWorkspace(media.matches);
      if (media.matches) {
        setTracksPanelOpen(false);
        setToolsPanelOpen(false);
      } else {
        setTracksPanelOpen(true);
      }
    };
    syncPanels();
    media.addEventListener("change", syncPanels);
    return () => media.removeEventListener("change", syncPanels);
  }, []);

  useEffect(() => {
    if (!compactWorkspace || (!tracksPanelOpen && !toolsPanelOpen)) return;
    const panelId = tracksPanelOpen ? "workspace-tracks" : "workspace-tools";
    const frame = requestAnimationFrame(() => {
      document.getElementById(panelId)?.querySelector<HTMLElement>("button, select, input")?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [compactWorkspace, tracksPanelOpen, toolsPanelOpen]);

  const showFullscreenControls = useCallback(() => {
    setFullscreenControlsVisible(true);
    if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current);
    if (window.matchMedia("(hover: none)").matches) return;
    hideControlsTimer.current = setTimeout(() => {
      if (!fullscreenControlsRef.current?.contains(document.activeElement) && !fullscreenControlsRef.current?.matches(":hover")) {
        setFullscreenControlsVisible(false);
      }
    }, 3500);
  }, []);

  useEffect(() => {
    function onFullscreenChange() {
      const active = document.fullscreenElement === scoreStageRef.current;
      setIsFullscreen(active);
      if (active) {
        setFullscreenError("");
        showFullscreenControls();
      } else {
        if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current);
        setFullscreenControlsVisible(true);
      }
    }
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current);
    };
  }, [showFullscreenControls]);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement === scoreStageRef.current) {
        await document.exitFullscreen();
        fullscreenButtonRef.current?.focus();
      } else if (scoreStageRef.current?.requestFullscreen && document.fullscreenEnabled) {
        await scoreStageRef.current.requestFullscreen();
      } else {
        setFullscreenError("La pantalla completa no está disponible en este navegador. Puedes usar el modo concentración.");
      }
    } catch {
      setFullscreenError("No se pudo cambiar a pantalla completa. Puedes usar el modo concentración.");
    }
  }
  const visibleTracks = useMemo(() => snapshot.tracks.filter((track) => track.visible), [snapshot.tracks]);
  const hasTablature = snapshot.tracks.some((track) => track.supportsTablature);

  const changePlayerMode = useCallback(
    (nextMode: PlayerUiMode) => {
      setPlayerMode(nextMode);
      writePlayerModeCookie(nextMode);
    }, [],
  );

  function buySingleWork() {
    router.push("/pago?tipo=work&item="+encodeURIComponent(manifest.work.slug));
  }

  const viewMode =
    snapshot.tracks.length > 0 && visibleTracks.length === snapshot.tracks.length
      ? "all"
      : visibleTracks.length === 1
        ? "single"
        : "custom";

  const selectViewMode = (value: string) => {
    if (value === "all") actions.showAllTracks();
    if (value === "single" && snapshot.tracks.length) {
      actions.showOnlyTrack(visibleTracks[0]?.index ?? snapshot.tracks[0].index);
    }
  };

  return (
    <div data-study={playerMode} data-tools={showTools} onKeyDown={event=>{
      const panel = compactWorkspace ? document.getElementById(tracksPanelOpen ? "workspace-tracks" : toolsPanelOpen ? "workspace-tools" : "") : null;
      if(event.key==="Escape"&&showTools&&!isFullscreen){setShowTools(false);toolsButton.current?.focus();return}
      if(event.key==="Escape"&&compactWorkspace&&tracksPanelOpen){setTracksPanelOpen(false);tracksPanelButton.current?.focus();return}
      if(event.key==="Escape"&&compactWorkspace&&toolsPanelOpen){setToolsPanelOpen(false);toolsPanelButton.current?.focus();return}
      if(event.key==="Tab"&&panel){
        const focusable=Array.from(panel.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],select:not([disabled]),input:not([disabled])'));
        const first=focusable[0],last=focusable[focusable.length-1];
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
      }
    }} className="mx-auto flex h-[100dvh] min-h-0 w-full max-w-[1600px] flex-col overflow-x-clip overflow-y-hidden bg-[#f8f4f0]">
      <header className="relative z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#e5dad3] bg-[#fffdfb] px-4 py-2 sm:px-6 lg:min-h-[68px] lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/biblioteca"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#e8dcd5] text-[#6d5146] transition hover:bg-[#f3e8e0] hover:text-[#8d3f21]"
            title="Volver a la biblioteca"
            aria-label="Volver a la biblioteca"
          >
            <ArrowBackRoundedIcon fontSize="small" />
          </Link>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-[#efe0d6] text-[#96401f]">
            <MusicNoteRoundedIcon />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a3593c]">Contemporáneo / Estudio</p>
            <h1 className="truncate font-serif text-xl font-bold text-[#241a17] sm:text-2xl">{manifest.work.title}{manifest.work.tempo ? <span className="ml-2 font-sans text-sm font-semibold text-[#715b50]">· {manifest.work.tempo} BPM</span> : null}</h1>
            <p className="truncate text-xs text-[#725f57]">
              {manifest.work.composer} · {manifest.edition.title}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div
            role="group"
            aria-label="Vista del reproductor"
            className="inline-flex h-10 items-center rounded-full border border-[#d9c3b4] bg-[#f6ece4] p-0.5 shadow-sm lg:absolute lg:left-1/2 lg:top-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2"
          >
            <button
              type="button"
              aria-pressed={playerMode === "easy"}
              onClick={() => changePlayerMode("easy")}
              className={
                "h-8 rounded-full px-3.5 text-xs font-bold transition " +
                (playerMode === "easy"
                  ? "bg-[#8d3f21] text-white shadow-sm"
                  : "text-[#634b40] hover:text-[#201816]")
              }
            >
              Instrumentos
            </button>
            <button
              type="button"
              aria-pressed={playerMode === "pro"}
              onClick={() => changePlayerMode("pro")}
              className={
                "h-8 rounded-full px-3.5 text-xs font-bold transition " +
                (playerMode === "pro"
                  ? "bg-[#201816] text-white shadow-sm"
                  : "text-[#634b40] hover:text-[#201816]")
              }
            >
              Partitura
            </button>
          </div>
          <Link
            href={`/obra/${manifest.work.slug}`}
            className="hidden h-9 items-center gap-1.5 rounded-full border border-[#e1d4cc] bg-white px-2 font-semibold text-[#624b40] transition hover:border-[#bb866c] hover:text-[#8d3f21] xl:inline-flex"
          >
            <span>Ficha<span className="hidden sm:inline"> editorial</span></span>
          </Link>
          {playerMode === "pro" ? (
            <>
            <button ref={toolsButton} type="button" aria-label={showTools ? "Cerrar ajustes de partitura" : "Abrir ajustes de partitura"} aria-expanded={showTools} aria-controls="score-settings" onClick={()=>setShowTools(v=>!v)} className="inline-flex h-11 items-center gap-2 rounded-full border border-[#ddc9bb] px-3 font-semibold text-[#783317] aria-expanded:bg-[#f7e5d8]"><TuneRoundedIcon fontSize="small"/><span className="hidden sm:inline">{showTools?"Cerrar ajustes":"Ajustes"}</span></button>
            <button ref={tracksPanelButton} type="button" aria-label={tracksPanelOpen ? "Cerrar pistas" : "Abrir pistas"} aria-expanded={tracksPanelOpen} aria-controls="workspace-tracks" onClick={() => { setToolsPanelOpen(false); setTracksPanelOpen((open) => !open); }} className="inline-flex h-11 items-center gap-2 rounded-full border border-[#ddc9bb] px-3 font-semibold text-[#783317] aria-expanded:bg-[#f7e5d8] lg:hidden"><TuneRoundedIcon fontSize="small"/><span className="hidden sm:inline">Pistas</span></button>
            <button ref={toolsPanelButton} type="button" aria-label={toolsPanelOpen ? "Cerrar herramientas" : "Abrir herramientas"} aria-expanded={toolsPanelOpen} aria-controls="workspace-tools" onClick={() => { setTracksPanelOpen(false); setToolsPanelOpen((open) => !open); }} className="inline-flex h-11 items-center gap-2 rounded-full border border-[#ddc9bb] px-3 font-semibold text-[#783317] aria-expanded:bg-[#f7e5d8] lg:hidden"><TuneRoundedIcon fontSize="small"/><span className="hidden sm:inline">Herramientas</span></button>
            <button type="button" onClick={() => { const next = !focusMode; setFocusMode(next); if (next) { setShowTools(false); setTracksPanelOpen(false); setToolsPanelOpen(false); } else if (!compactWorkspace) setTracksPanelOpen(true); }} aria-label={focusMode ? "Salir de concentración" : "Activar concentración"} aria-pressed={focusMode} className={"inline-flex h-11 items-center gap-2 rounded-full border px-3 font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a34b2b] lg:h-9 " + (focusMode ? "border-[#9a4525] bg-[#9a4525] text-white" : "border-[#e1d4cc] bg-white text-[#624b40] hover:border-[#bb866c]")}>
              {focusMode ? <FullscreenExitRoundedIcon fontSize="small" /> : <FullscreenRoundedIcon fontSize="small" />}
              <span className="hidden lg:inline">{focusMode ? "Salir de concentración" : "Concentración"}</span>
            </button></>
          ) : null}
          <span className="hidden h-9 items-center gap-2 rounded-full border border-[#e1d4cc] bg-white px-3 font-semibold text-[#4f3d36] sm:inline-flex">
            {manifest.capabilities.canPlayFull ? (
              <CheckCircleOutlineRoundedIcon className="text-[#417548]" fontSize="small" />
            ) : (
              <LockOutlinedIcon className="text-[#9a5032]" fontSize="small" />
            )}
            {manifest.capabilities.canPlayFull ? "Edición completa" : "Vista previa"}
          </span>
          <span className="hidden sm:inline-block rounded-full bg-[#f1e5dd] px-3 py-2 font-semibold text-[#7f472f]">
            {manifest.viewer.displayName}
          </span>
        </div>
      </header>

      {playerMode === "easy" ? (
        <>
          <BeginnerVisualGuide
            key={manifest.edition.id}
            snapshot={snapshot}
            youtubeUrl={manifest.work.youtubeUrl}
            onToggleMetronome={actions.toggleMetronome}
            onMix={actions.setGuideMix}
            loading={editionLoading}
          >
            {manifest.availableEditions.length > 1 ? (
                <select
                  aria-label="Cambiar arreglo"
                  value={manifest.edition.id}
                  disabled={editionLoading}
                  onChange={(e) => onEditionChange(e.target.value)}
                  className="h-8 rounded-md border border-[#e2d6ce] bg-white px-2 text-xs font-semibold text-[#392923]"
                >
                  {manifest.availableEditions.map((ed) => (
                    <option key={ed.id} value={ed.id}>
                      {ed.title}
                    </option>
                  ))}
                </select>
              ) : null}
          </BeginnerVisualGuide>
          {manifest.limitation ? (
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#e5cbb8] bg-[#fff6ef] px-4 py-2 text-xs text-[#5f3a28] sm:px-6">
              <span>{manifest.limitation.reason}</span>
              <div className="flex flex-wrap items-center gap-2">
                {manifest.work.priceCents ? (
                  <button
                    type="button"
                    onClick={() => void buySingleWork()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#8d3f21] px-3 py-1.5 font-bold text-white transition hover:bg-[#733217] disabled:opacity-50"
                  >
                    <ShoppingBagOutlinedIcon sx={{ fontSize: 15 }} />
                    {`Probar pago ($${(manifest.work.priceCents / 100).toFixed(2)} USD)`}
                  </button>
                ) : null}
                <Link href="/pricing" className="font-bold text-[#8d3f21] underline">
                  Ver planes Plus / Pro
                </Link>
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      {manifest.viewer.status === "authenticated" ? (
        <details className="shrink-0 border-b border-[#e5dad3] bg-[#fffdfb] px-5 max-h-[38dvh] overflow-auto">
          <summary className="cursor-pointer py-2.5 text-xs font-bold text-[#8d3f21]">
            Mi estudio · Progreso, repeticiones y notas
          </summary>
          <StudyPanel
            key={manifest.edition.id}
            slug={manifest.work.slug}
            editionId={manifest.edition.id}
            positionMs={snapshot.positionMs}
            tickPosition={snapshot.currentTick}
            endTick={snapshot.endTick}
            loopStartTick={snapshot.loopStartTick}
            loopEndTick={snapshot.loopEndTick}
            playbackSpeed={snapshot.playbackSpeed}
            ready={snapshot.isPlayerReady}
            onResume={(position, speed) => {
              actions.setPlaybackSpeed(speed);
              actions.seek(position);
            }}
            onApplyLoop={(startTick, endTick) => actions.applyLoopRange(startTick, endTick)}
            onClearLoop={() => actions.clearLoopRange()}
          />
        </details>
      ) : null}
      {playerMode === "pro" ? (
      <section className="shrink-0 border-b border-[#e5dad3] bg-[#fbf7f4] px-4 py-3 shadow-sm sm:px-6 lg:px-8" id="score-settings" aria-label="Configuración de la partitura">
        <div className="flex flex-wrap items-end gap-3">
          <Link className="flex min-h-11 items-center text-sm font-semibold text-[#8d3f21] lg:hidden" href={"/obra/"+manifest.work.slug}>Ver ficha editorial →</Link>
          <ControlSelect
            label="Edición"
            value={manifest.edition.id}
            disabled={editionLoading}
            onChange={onEditionChange}
          >
            {manifest.availableEditions.map((edition) => (
              <option key={edition.id} value={edition.id}>
                {edition.title} · {edition.instrument}
              </option>
            ))}
          </ControlSelect>

          <ControlSelect label="Vista" value={viewMode} onChange={selectViewMode}>
            <option value="all">Partitura completa</option>
            <option value="single">Una parte</option>
            <option value="custom">Personalizada</option>
          </ControlSelect>

          <ControlSelect
            label="Escuchar"
            value={snapshot.listeningMode}
            onChange={(value) => actions.setListeningMode(value as "all" | "visible" | "custom")}
          >
            <option value="all">Todos los instrumentos</option>
            <option value="visible">Solo partes visibles</option>
            <option value="custom">Mezcla personalizada</option>
          </ControlSelect>

          <div className="ml-auto flex items-center gap-2">
            <ToolButton
              label="Reducir zoom"
              disabled={snapshot.phase !== "ready"}
              onClick={() => actions.setZoom(snapshot.zoom - 0.05)}
            >
              <RemoveRoundedIcon />
            </ToolButton>
            <span className="min-w-12 text-center text-xs font-bold tabular-nums text-[#604b42]">
              {Math.round(snapshot.zoom * 100)}%
            </span>
            <ToolButton
              label="Aumentar zoom"
              disabled={snapshot.phase !== "ready"}
              onClick={() => actions.setZoom(snapshot.zoom + 0.05)}
            >
              <AddRoundedIcon />
            </ToolButton>
            <span className="mx-1 h-7 w-px bg-[#e3d7cf]" aria-hidden="true" />
            <button ref={fullscreenButtonRef} type="button" onClick={() => void toggleFullscreen()} aria-label="Abrir partitura en pantalla completa" title="Pantalla completa" className="grid h-10 w-10 place-items-center rounded-md border border-[#e4d8d0] bg-[#fffdfb] text-[#49362f] transition hover:border-[#ad674d] hover:text-[#8d3f21] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a34b2b]">
              <FullscreenRoundedIcon />
            </button>
          </div>
        </div>
        {fullscreenError ? <p role="status" className="mt-2 text-xs text-[#9a3e27]">{fullscreenError}</p> : null}
      </section>
      ) : null}

      <div aria-hidden={playerMode === "easy"} className={playerMode === "easy" ? "pointer-events-none fixed -left-[3000px] top-0 h-[720px] w-[1000px] overflow-hidden opacity-0 invisible" : "order-2 grid min-h-0 flex-1 bg-[#f6efe6] lg:order-none " + (focusMode ? "lg:grid-cols-[minmax(0,1fr)]" : tracksPanelOpen ? (toolsPanelOpen ? "lg:grid-cols-[240px_minmax(0,1fr)_220px]" : "lg:grid-cols-[240px_minmax(0,1fr)_56px]") : (toolsPanelOpen ? "lg:grid-cols-[56px_minmax(0,1fr)_220px]" : "lg:grid-cols-[56px_minmax(0,1fr)_56px]"))}>
        {compactWorkspace && playerMode === "pro" && !focusMode && (tracksPanelOpen || toolsPanelOpen) ? <button type="button" aria-label="Cerrar panel" onClick={() => { const closeTracks=tracksPanelOpen; setTracksPanelOpen(false); setToolsPanelOpen(false); (closeTracks ? tracksPanelButton : toolsPanelButton).current?.focus(); }} className="fixed inset-0 z-40 bg-[#241a17]/20 backdrop-blur-[6px] lg:hidden" /> : null}
        {!focusMode && playerMode === "pro" ? <aside id="workspace-tracks" aria-label="Pistas e instrumentos" aria-modal={compactWorkspace && tracksPanelOpen ? true : undefined} role={compactWorkspace && tracksPanelOpen ? "dialog" : undefined} data-has-solo={snapshot.tracks.some((track) => track.solo)} className={"order-2 flex min-h-0 min-w-0 flex-col border-t border-[#e7ddd6] bg-[#fffaf6] transition-[width,transform,opacity] duration-200 lg:order-1 lg:border-r lg:border-t-0 " + (compactWorkspace ? (tracksPanelOpen ? "fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+7rem)] z-50 max-h-[min(68dvh,580px)] overflow-auto rounded-2xl border shadow-2xl backdrop-blur-md lg:static lg:z-auto lg:max-h-none lg:rounded-none lg:shadow-none" : "hidden lg:flex") : "")}>
          <div className={"flex min-h-[60px] items-center border-b border-[#e7ddd6] " + (tracksPanelOpen ? "justify-between px-4 py-3" : "justify-center px-1 py-2")}>
            {tracksPanelOpen ? <div>
              <h2 className="text-sm font-bold text-[#30231e]">Pistas / Instrumentos</h2>
              <p className="mt-0.5 text-xs text-[#806e65]">{snapshot.tracks.length} instrumentos · vista y sonido independientes</p>
            </div> : null}
            <button type="button" onClick={() => setTracksPanelOpen((open) => !open)} aria-expanded={tracksPanelOpen} aria-label={tracksPanelOpen ? "Plegar panel de pistas" : "Abrir panel de pistas"} title={tracksPanelOpen ? "Plegar pistas" : "Abrir pistas"} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-[#8d3f21] hover:bg-[#f4e7de] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8d3f21]">
              {tracksPanelOpen ? <KeyboardArrowLeftRoundedIcon /> : <TuneRoundedIcon />}
            </button>
          </div>

          {tracksPanelOpen ? <>
          <div className="max-h-80 overflow-auto lg:max-h-none lg:min-h-0 lg:flex-1">
            {snapshot.tracks.length ? (
              snapshot.tracks.map((track) => (
                <TrackRow
                  key={track.index}
                  track={track}
                  hasSolo={snapshot.tracks.some((candidate) => candidate.solo)}
                  onVisible={() => actions.setTrackVisible(track.index, !track.visible)}
                  onOnly={() => actions.showOnlyTrack(track.index)}
                  onMute={() => actions.toggleTrackMute(track.index)}
                  onSolo={() => actions.toggleTrackSolo(track.index)}
                  onVolume={(value) => actions.setTrackVolume(track.index, value)}
                />
              ))
            ) : (
              <p className="px-4 py-6 text-sm text-[#75645d]">Analizando instrumentos...</p>
            )}
          </div>

          <div className="border-t border-[#e7ddd6] bg-[#fbf7f4] p-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={actions.showAllTracks}
                className="h-11 flex-1 rounded-md border border-[#dfd1c8] bg-white px-2 text-xs font-semibold text-[#654d43] hover:border-[#b97c62]"
              >
                Mostrar todas
              </button>
              <button
                type="button"
                onClick={() => actions.setListeningMode("visible")}
                className="h-11 flex-1 rounded-md border border-[#dfd1c8] bg-white px-2 text-xs font-semibold text-[#654d43] hover:border-[#b97c62]"
              >
                Oír visibles
              </button>
            </div>
          </div>
          </> : null}
        </aside> : null}

        <section ref={scoreStageRef} aria-label="Área de partitura" onPointerMove={isFullscreen ? showFullscreenControls : undefined} onPointerDown={isFullscreen ? showFullscreenControls : undefined} onFocusCapture={isFullscreen ? showFullscreenControls : undefined} className={"order-1 flex min-h-0 min-w-0 flex-col bg-[#f6efe6] lg:order-2 " + (isFullscreen ? "relative h-full w-full" : "")}>
          <div className={isFullscreen ? "hidden" : "flex min-h-12 shrink-0 items-center justify-between border-b border-[#e4d9d1] bg-[#fffdfb] px-4"}>
            <div className="flex h-12 items-center gap-1">
              {(["score", "tab", "score-tab"] as NotationMode[]).map((mode) => {
                const labels: Record<NotationMode, string> = {
                  score: "Pentagrama",
                  tab: "Tablatura",
                  "score-tab": "Ambos",
                };
                const disabled = mode !== "score" && !hasTablature;
                return (
                  <button
                    key={mode}
                    type="button"
                    disabled={disabled}
                    title={disabled ? "Esta obra no incluye tablatura" : undefined}
                    aria-pressed={snapshot.notationMode === mode}
                    onClick={() => actions.setNotationMode(mode)}
                    className={
                      "h-12 border-b-2 px-4 text-sm font-semibold transition disabled:opacity-30 " +
                      (snapshot.notationMode === mode
                        ? "border-[#9a4525] text-[#8b371b]"
                        : "border-transparent text-[#6f5b52] hover:text-[#8b371b]")
                    }
                  >
                    {labels[mode]}
                  </button>
                );
              })}
            </div>
            <div className="hidden items-center gap-3 text-xs text-[#79675e] sm:flex">
              <ZoomInRoundedIcon sx={{ fontSize: 17 }} />
              {visibleTracks.length} de {snapshot.tracks.length} partes
            </div>
          </div>

          <div ref={scrollRef} className={"relative min-h-0 flex-1 overflow-auto bg-[#f6efe6] p-3 pb-[112px] sm:p-5 sm:pb-[112px] lg:p-6 lg:pb-[112px] " + (isFullscreen ? "pb-36 sm:pb-32" : "")}>
            {snapshot.phase === "loading" || editionLoading ? (
              <div className="absolute inset-x-0 top-0 z-20 h-1 overflow-hidden bg-[#ead8ca]">
                <div className="h-full w-1/2 animate-pulse bg-[#8d3f21]" />
              </div>
            ) : null}
            {snapshot.phase === "error" ? (
              <div className="relative z-10 m-4 rounded-md border border-red-200 bg-red-50 p-5 text-sm text-red-800">
                <strong className="block">No se pudo abrir la partitura</strong>
                <span className="mt-1 block">{snapshot.error}</span>
              </div>
            ) : null}
            <div className="mx-auto min-h-full max-w-[960px] overflow-hidden rounded-xl border border-[#e1d7cf] bg-white shadow-[0_12px_34px_rgba(83,54,42,0.10)]">
              <div ref={containerRef} className="alphatab-score w-full" />
              {snapshot.credits.length > 0 && <footer className="space-y-1 px-5 pb-7 pt-4 text-center text-xs leading-5 text-[#725f57]">{snapshot.credits.map((credit,i)=><p key={i}>{credit}</p>)}</footer>}
            </div>
          </div>
          {isFullscreen ? <>
            <button type="button" onClick={() => void toggleFullscreen()} aria-label="Salir de pantalla completa" title="Salir de pantalla completa (Esc)" className="absolute right-4 top-4 z-30 inline-flex h-11 items-center gap-2 rounded-full border border-[#e4d5cb] bg-[#fffdfb]/95 px-4 text-sm font-semibold text-[#60483d] shadow-lg shadow-[#54382a]/10 backdrop-blur transition hover:border-[#ba846b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a34b2b]">
              <FullscreenExitRoundedIcon fontSize="small" /><span className="hidden sm:inline">Salir</span>
            </button>
            <div ref={fullscreenControlsRef} onFocus={showFullscreenControls} onBlur={showFullscreenControls} onMouseLeave={showFullscreenControls} className={"absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-20 w-[calc(100%-2rem)] max-w-[700px] -translate-x-1/2 rounded-2xl border border-[#e9ddd5] bg-[#fffdfb]/95 px-3 py-3 text-[#3e2b23] shadow-[0_12px_40px_rgba(48,32,24,0.18)] backdrop-blur-md transition-opacity duration-300 focus-within:pointer-events-auto focus-within:opacity-100 sm:px-5 " + (fullscreenControlsVisible ? "opacity-100" : "pointer-events-none opacity-0")} aria-label="Controles de pantalla completa">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                <ToolButton label="Volver al inicio" onClick={actions.restart} disabled={!snapshot.isPlayerReady}><ReplayRoundedIcon /></ToolButton>
                <button type="button" aria-label={snapshot.isPlaying ? "Pausar" : "Reproducir"} disabled={!snapshot.isPlayerReady} onClick={actions.playPause} className="grid h-11 w-11 place-items-center rounded-full bg-[#a44724] text-white transition hover:bg-[#843519] disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a34b2b]">{snapshot.isPlaying ? <PauseRoundedIcon /> : <PlayArrowRoundedIcon />}</button>
                <ToolButton label="Detener" onClick={actions.stop} disabled={!snapshot.isPlayerReady}><StopRoundedIcon /></ToolButton>
                <span className="mx-1 h-7 w-px bg-[#eadbd1]" aria-hidden="true" />
                <ToolButton label="Reducir zoom" onClick={() => actions.setZoom(snapshot.zoom - 0.05)} disabled={snapshot.phase !== "ready"}><RemoveRoundedIcon /></ToolButton>
                <span className="min-w-10 text-center text-xs font-bold tabular-nums">{Math.round(snapshot.zoom * 100)}%</span>
                <ToolButton label="Aumentar zoom" onClick={() => actions.setZoom(snapshot.zoom + 0.05)} disabled={snapshot.phase !== "ready"}><AddRoundedIcon /></ToolButton>
                <label className="ml-1 flex items-center gap-1 text-xs font-semibold"><span className="sr-only">Velocidad en pantalla completa</span><SpeedRoundedIcon fontSize="small" /><select value={snapshot.playbackSpeed} onChange={(event) => actions.setPlaybackSpeed(Number(event.target.value))} className="h-10 rounded-lg border border-[#e4d8d0] bg-white px-2 text-xs">{[0.5, 0.75, 1, 1.25, 1.5].map(speed => <option key={speed} value={speed}>{String(speed).replace(".", ",")}×</option>)}</select></label>
              </div>
              <div className="mt-2 grid grid-cols-[38px_1fr_38px] items-center gap-2 text-[11px] font-semibold tabular-nums text-[#806b60]"><span>{formatTime(snapshot.positionMs)}</span><input aria-label="Posición de reproducción en pantalla completa" type="range" min="0" max={Math.max(snapshot.durationMs, 1)} step="50" value={Math.min(snapshot.positionMs, Math.max(snapshot.durationMs, 1))} disabled={!snapshot.isPlayerReady} onChange={(event) => actions.seek(Number(event.target.value))} className="w-full accent-[#9a4525]" /><span className="text-right">{formatTime(snapshot.durationMs)}</span></div>
            </div>
          </> : null}
        </section>

        {!focusMode && playerMode === "pro" ? <aside id="workspace-tools" aria-label="Herramientas de estudio" aria-modal={compactWorkspace && toolsPanelOpen ? true : undefined} role={compactWorkspace && toolsPanelOpen ? "dialog" : undefined} className={"order-3 min-w-0 border-t border-[#e7ddd6] bg-[#fffaf6] transition-[width,transform,opacity] duration-200 lg:min-h-0 lg:overflow-auto lg:border-l lg:border-t-0 " + (compactWorkspace ? (toolsPanelOpen ? "fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+7rem)] z-50 max-h-[min(68dvh,580px)] overflow-auto rounded-2xl border shadow-2xl backdrop-blur-md lg:static lg:z-auto lg:max-h-none lg:rounded-none lg:shadow-none" : "hidden lg:block") : "")}>
          <div className={"flex min-h-[60px] items-center border-b border-[#e7ddd6] " + (toolsPanelOpen ? "justify-between px-4 py-3" : "justify-center px-1 py-2")}>
            {toolsPanelOpen ? <h2 className="text-sm font-bold text-[#30231e]">Herramientas</h2> : null}
            <button type="button" onClick={() => setToolsPanelOpen((open) => !open)} aria-expanded={toolsPanelOpen} aria-label={toolsPanelOpen ? "Plegar herramientas de estudio" : "Abrir herramientas de estudio"} title={toolsPanelOpen ? "Plegar herramientas" : "Abrir herramientas"} className={"grid h-11 w-11 shrink-0 place-items-center rounded-lg text-[#8d3f21] hover:bg-[#f4e7de] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8d3f21] " + (toolsPanelOpen ? "" : "lg:[writing-mode:vertical-rl]")}>
              {toolsPanelOpen ? <KeyboardArrowRightRoundedIcon /> : <><TuneRoundedIcon /><span className="hidden text-xs font-semibold lg:inline">Herramientas</span></>}
            </button>
          </div>
          {toolsPanelOpen ? <>
          <section className="border-b border-[#e7ddd6] p-4">
            <p className="text-xs leading-5 text-[#806e65]">Adapta la partitura a tu práctica.</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <ToolButton label="Bajar un semitono" onClick={() => actions.setTranspose(snapshot.transposeSemitones - 1)}>
                <RemoveRoundedIcon />
              </ToolButton>
              <div className="grid h-10 place-items-center rounded-md border border-[#e3d7cf] bg-white text-xs font-bold text-[#5d463d]">
                {snapshot.transposeSemitones > 0 ? "+" : ""}{snapshot.transposeSemitones}
              </div>
              <ToolButton label="Subir un semitono" onClick={() => actions.setTranspose(snapshot.transposeSemitones + 1)}>
                <AddRoundedIcon />
              </ToolButton>
              <ToolButton label="Metrónomo" active={snapshot.metronomeEnabled} onClick={actions.toggleMetronome}>
                <GraphicEqRoundedIcon />
              </ToolButton>
              <ToolButton label="Cuenta de entrada" active={snapshot.countInEnabled} onClick={actions.toggleCountIn}>
                <TimerOutlinedIcon />
              </ToolButton>
            </div>
            <p className="mt-3 text-center text-[11px] text-[#806e65]">Transportar {snapshot.transposeSemitones} semitonos</p>
          </section>

          <section className="p-4">
            <h2 className="text-sm font-bold text-[#30231e]">Información</h2>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold">
              <span className="rounded-full border border-[#e1d4cc] bg-white px-3 py-1.5 text-[#4f3d36]">{manifest.capabilities.canPlayFull ? "Edición completa" : "Vista previa"}</span>
              <span className="rounded-full bg-[#f1e5dd] px-3 py-1.5 text-[#7f472f]">{manifest.viewer.displayName}</span>
            </div>
            <Link href={`/obra/${manifest.work.slug}`} className="mt-3 inline-flex min-h-11 items-center text-xs font-bold text-[#8d3f21] hover:underline">Ficha editorial →</Link>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-[#806e65]">Formato</dt>
                <dd className="font-bold uppercase text-[#3d2d27]">{manifest.scoreVersion.sourceFormat}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#806e65]">Edición</dt>
                <dd className="text-right font-bold text-[#3d2d27]">{manifest.edition.instrument}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#806e65]">Motor</dt>
                <dd className="text-right font-bold text-[#3d2d27]">{snapshot.soundFontLabel} ({Math.round(snapshot.soundFontProgress * 100)}%)</dd>
              </div>
            </dl>

            {manifest.downloads?.length ? (
              <div className="mt-4 border-t border-[#e7ddd6] pt-4">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#806e65]">Material adjunto</h3>
                <div className="mt-2 space-y-2">
                  {manifest.downloads.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!item.allowed}
                      onClick={async () => {
                        const res = await fetch(`/api/studio/assets/${encodeURIComponent(item.id)}/access-url?disposition=attachment`);
                        const payload = await res.json();
                        if (res.ok && payload.url) window.location.assign(payload.url);
                      }}
                      title={item.allowed ? `Descargar ${item.originalName}` : "Requiere sesión o membresía activa"}
                      className="flex w-full items-center justify-between gap-2 rounded-md border border-[#dfd1c8] bg-white px-2.5 py-2 text-left text-xs font-semibold text-[#4f3d36] transition hover:border-[#8d3f21] hover:text-[#8d3f21] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span className="truncate uppercase">{item.kind}</span>
                      <DownloadRoundedIcon sx={{ fontSize: 15 }} />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {manifest.limitation ? (
              <div className="mt-4 rounded-md border border-[#d7b5a2] bg-[#fff8f2] p-3">
                <p className="text-xs leading-5 text-[#6d4635]">{manifest.limitation.reason}</p>
                {manifest.work.priceCents ? (
                  <button
                    type="button"
                    onClick={() => void buySingleWork()}
                    className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#8d3f21] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#733217] disabled:opacity-50"
                  >
                    <ShoppingBagOutlinedIcon sx={{ fontSize: 14 }} />
                    {`Probar pago ($${(manifest.work.priceCents / 100).toFixed(2)})`}
                  </button>
                ) : null}
                <Link href="/pricing" className="mt-2 inline-flex text-xs font-bold text-[#8d3f21] hover:underline">
                  Ver membresías Plus / Pro
                </Link>
              </div>
            ) : null}
          </section>
          </> : null}
        </aside> : null}
      </div>

      <section aria-label="Controles de reproducción" className="ct-transport order-3 mx-auto grid min-h-[82px] w-full max-w-[1180px] shrink-0 gap-1.5 rounded-[24px] border border-[#e5d8ce] bg-[#fffdfb]/95 px-3 py-2.5 shadow-[0_8px_28px_rgba(66,43,34,0.10)] backdrop-blur-sm sm:gap-3 sm:px-5 lg:order-none lg:grid-cols-[220px_minmax(300px,1fr)_220px] lg:items-center">
        <div className="hidden min-w-0 items-center gap-3 lg:flex">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-md bg-[#eadbd1] text-[#913b1d]">
            <LibraryMusicRoundedIcon />
          </span>
          <div className="min-w-0">
            <strong className="block truncate font-serif text-base text-[#2b1e1a]">{manifest.work.title}</strong>
            <span className="block truncate text-xs text-[#79665d]">{manifest.work.composer}</span>
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex items-center justify-center gap-2">
            <ToolButton label={snapshot.metronomeEnabled ? "Desactivar metrónomo" : "Activar metrónomo"} active={snapshot.metronomeEnabled} onClick={actions.toggleMetronome}>
              <GraphicEqRoundedIcon />
            </ToolButton>
            <span className="hidden text-xs font-semibold tabular-nums text-[#765e53] sm:inline">{manifest.work.tempo ?? "—"} BPM</span>
            <ToolButton label="Volver al inicio" onClick={actions.restart} disabled={!snapshot.isPlayerReady}>
              <ReplayRoundedIcon />
            </ToolButton>
            <button
              type="button"
              aria-label={snapshot.isPlaying ? "Pausar" : "Reproducir"}
              disabled={!snapshot.isPlayerReady}
              onClick={actions.playPause}
              className="grid h-[54px] w-[54px] place-items-center rounded-full border-[5px] border-[#f2e8e0] bg-[#a44724] text-white shadow-[0_4px_12px_rgba(132,53,25,0.25)] transition hover:bg-[#843519] disabled:opacity-40"
            >
              {snapshot.isPlaying ? <PauseRoundedIcon /> : <PlayArrowRoundedIcon />}
            </button>
            <ToolButton label="Detener" onClick={actions.stop} disabled={!snapshot.isPlayerReady}>
              <StopRoundedIcon />
            </ToolButton>
            <ToolButton label="Repetir" active={snapshot.looping} onClick={actions.toggleLooping} disabled={!snapshot.isPlayerReady}>
              <LoopRoundedIcon />
            </ToolButton>
          </div>
          <div className="mt-2 grid grid-cols-[42px_1fr_42px] items-center gap-2 text-[11px] font-semibold tabular-nums text-[#746159]">
            <span>{formatTime(snapshot.positionMs)}</span>
            <input
              aria-label="Posición de reproducción"
              type="range"
              min="0"
              max={Math.max(snapshot.durationMs, 1)}
              step="50"
              value={Math.min(snapshot.positionMs, Math.max(snapshot.durationMs, 1))}
              disabled={!snapshot.isPlayerReady}
              onChange={(event) => actions.seek(Number(event.target.value))}
              className="w-full accent-[#9a4525]"
            />
            <span className="text-right">{formatTime(snapshot.durationMs)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-end">
          <div className="flex items-center gap-1 rounded-full border border-[#e8d9ce] bg-[#fffaf6] px-1">
            <button type="button" aria-label="Bajar un semitono" onClick={() => actions.setTranspose(snapshot.transposeSemitones - 1)} className="grid h-11 w-11 place-items-center rounded-full text-[#765e53] hover:bg-[#f2e6de] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8d3f21]">−</button>
            <span className="min-w-8 text-center text-xs font-bold tabular-nums text-[#604b42]">{snapshot.transposeSemitones > 0 ? "+" : ""}{snapshot.transposeSemitones}</span>
            <button type="button" aria-label="Subir un semitono" onClick={() => actions.setTranspose(snapshot.transposeSemitones + 1)} className="grid h-11 w-11 place-items-center rounded-full text-[#765e53] hover:bg-[#f2e6de] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8d3f21]">+</button>
          </div>
          <SpeedRoundedIcon className="text-[#765e53]" fontSize="small" />
          <select
            aria-label="Velocidad"
            value={snapshot.playbackSpeed}
            onChange={(event) => actions.setPlaybackSpeed(Number(event.target.value))}
            className="h-9 rounded-md border border-[#e1d4cc] bg-white px-2 text-xs font-bold text-[#523d34]"
          >
            {[0.5, 0.75, 1, 1.25, 1.5].map(speed => (
              <option key={speed} value={speed}>{String(speed).replace(".", ",")}×</option>
            ))}
          </select>
          <MasterVolume value={snapshot.masterVolume} onChange={actions.setMasterVolume} />
        </div>
      </section>
    </div>
  );
}

export default function MusicWorkspace({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const initialEdition = searchParams.get("edition");
  const [manifest, setManifest] = useState<PlaybackManifest | null>(null);
  const [editionId, setEditionId] = useState<string | null>(initialEdition);
  const [editionLoading, setEditionLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const query = editionId ? "?edition=" + encodeURIComponent(editionId) : "";
    fetch("/api/playback/works/" + encodeURIComponent(slug) + "/manifest" + query, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.message || payload.error || "No se pudo cargar el workspace.");
        }
        setManifest(payload as PlaybackManifest);
      })
      .catch((caughtError) => {
        if (caughtError instanceof DOMException && caughtError.name === "AbortError") return;
        setError(caughtError instanceof Error ? caughtError.message : "No se pudo cargar el workspace.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setEditionLoading(false);
      });

    return () => controller.abort();
  }, [slug, editionId]);

  const changeEdition = (nextEditionId: string) => {
    if (nextEditionId === manifest?.edition.id) return;
    setEditionLoading(true);
    setError("");
    setEditionId(nextEditionId);
  };

  if (error && !manifest) {
    return (
      <main className="min-h-screen bg-[#f5efea] px-6 pt-32 text-[#201816]">
        <div className="mx-auto max-w-3xl rounded-md border border-red-200 bg-red-50 p-6 text-red-800">
          <strong className="block text-lg">Workspace no disponible</strong>
          <p className="mt-2">{error}</p>
        </div>
      </main>
    );
  }

  if (!manifest) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f5efea] px-6 text-[#5f4d46]">
        <div className="text-center">
          <span className="mx-auto block h-8 w-8 animate-spin rounded-full border-2 border-[#d8b9a7] border-t-[#8d3f21]" />
          <p className="mt-4 text-sm font-semibold">Preparando workspace musical...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5efea] text-[#201816]">
      <WorkspacePlayer
        manifest={manifest}
        editionLoading={editionLoading}
        onEditionChange={changeEdition}
      />
    </main>
  );
}
