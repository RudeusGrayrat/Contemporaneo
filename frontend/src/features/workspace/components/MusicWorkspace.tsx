"use client";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import FilterCenterFocusRoundedIcon from "@mui/icons-material/FilterCenterFocusRounded";
import KeyboardArrowLeftRoundedIcon from "@mui/icons-material/KeyboardArrowLeftRounded";
import KeyboardArrowRightRoundedIcon from "@mui/icons-material/KeyboardArrowRightRounded";
import FullscreenRoundedIcon from "@mui/icons-material/FullscreenRounded";
import FullscreenExitRoundedIcon from "@mui/icons-material/FullscreenExitRounded";
import GraphicEqRoundedIcon from "@mui/icons-material/GraphicEqRounded";
import HeadphonesRoundedIcon from "@mui/icons-material/HeadphonesRounded";
import QueueMusicRoundedIcon from "@mui/icons-material/QueueMusicRounded";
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
import ViewSidebarRoundedIcon from "@mui/icons-material/ViewSidebarRounded";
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
  round = false,
}: {
  active?: boolean;
  disabled?: boolean;
  label: string;
  onClick: () => void;
  children: ReactNode;
  compact?: boolean;
  round?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      data-active={active ? "true" : undefined}
      disabled={disabled}
      onClick={onClick}
      className={
        "grid shrink-0 place-items-center border transition disabled:cursor-not-allowed disabled:opacity-35 " +
        (round ? "rounded-full " : "rounded-md ") +
        (compact ? "h-9 w-9 " : "h-10 w-10 ") +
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

function WorkspacePanelSwitcher({
  active,
  onSelect,
}: {
  active: "tracks" | "tools";
  onSelect: (panel: "tracks" | "tools") => void;
}) {
  return (
    <div role="group" aria-label="Paneles del workspace" className="grid w-full grid-cols-2 gap-1 rounded-lg bg-[#f4ede8] p-1 lg:hidden">
      <button type="button" aria-pressed={active === "tracks"} onClick={() => onSelect("tracks")} className={"inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-semibold transition " + (active === "tracks" ? "bg-white text-[#843b20] shadow-sm" : "text-[#715c52] hover:bg-white/70")}>
        <QueueMusicRoundedIcon sx={{ fontSize: 17 }} />Pistas
      </button>
      <button type="button" aria-pressed={active === "tools"} onClick={() => onSelect("tools")} className={"inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-semibold transition " + (active === "tools" ? "bg-white text-[#843b20] shadow-sm" : "text-[#715c52] hover:bg-white/70")}>
        <TuneRoundedIcon sx={{ fontSize: 17 }} />Ajustes
      </button>
    </div>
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
  const isBbClarinet = /^Clarinete en Si bemol$/i.test(track.name.replace(/\u00a0/g, " "));
  const displayName = isBbClarinet ? "Clarinete" : track.name.replace(/\u00a0/g, " ");
  const instrumentDetail = isBbClarinet ? `${track.instrument} · Si♭` : track.instrument;

  return (
    <article data-active={hasSolo ? track.solo : track.visible && !track.muted} className={"border-b border-[#eadfd8] px-2 py-2.5 transition-[opacity,filter,background-color] duration-200 " + (track.visible ? "bg-[#fffdfb]" : "bg-[#f8f4f0]")}>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <strong className="block break-words text-sm leading-5 text-[#281d19]" title={track.name.replace(/\u00a0/g, " ")}>{displayName}</strong>
              <span className="mt-0.5 block break-words text-[11px] text-[#7a6860]">
                {instrumentDetail}{track.supportsTablature ? " · tablatura" : ""}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <button type="button" onClick={onOnly} aria-label={"Mostrar solo la partitura de " + track.name} title="Mostrar solo esta partitura" className="grid h-8 w-8 place-items-center rounded-lg text-[#8b7367] transition hover:bg-[#f4e7de] hover:text-[#8d3f21] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a34b2b]">
                <FilterCenterFocusRoundedIcon sx={{ fontSize: 18 }} />
              </button>
              <button type="button" onClick={onVisible} aria-pressed={track.visible} aria-label={(track.visible ? "Ocultar partitura de " : "Mostrar partitura de ") + track.name} title={track.visible ? "Ocultar partitura" : "Mostrar partitura"} className={"grid h-8 w-8 place-items-center rounded-lg border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a34b2b] " + (track.visible ? "border-[#e9d7cc] bg-[#f9eee7] text-[#9a4525]" : "border-transparent text-[#9c8b82] hover:bg-white")}>
                {track.visible ? <VisibilityRoundedIcon sx={{ fontSize: 19 }} /> : <VisibilityOffRoundedIcon sx={{ fontSize: 19 }} />}
              </button>
            </div>
          </div>

          <div className="mt-1 flex items-center gap-1">
            <button type="button" onClick={onMute} aria-label={(track.muted || track.volume === 0 ? "Activar sonido de " : "Silenciar ") + track.name} aria-pressed={track.muted || track.volume === 0} title={track.muted || track.volume === 0 ? "Activar sonido" : "Silenciar"} className={"grid h-8 w-8 shrink-0 place-items-center rounded-lg transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a34b2b] " + (track.muted || track.volume === 0 ? "bg-[#33241e] text-white" : "text-[#896d5f] hover:bg-[#f4e7de] hover:text-[#8d3f21]")}>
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
              className="h-8 min-w-0 flex-1 accent-[#9a4525]"
            />
            <span className="w-8 text-right text-[10px] font-semibold tabular-nums text-[#8a7469]">{Math.round(track.volume * 100)}%</span>
            <button
              type="button"
              onClick={onSolo}
              aria-label={(track.solo ? "Desactivar solo de " : "Escuchar solo ") + track.name}
              aria-pressed={track.solo}
              title={track.solo ? "Restaurar mezcla anterior" : "Escuchar solo este instrumento"}
              className={
                "grid h-8 w-8 shrink-0 place-items-center rounded-lg border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a34b2b] " +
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
  const [tracksPanelOpen, setTracksPanelOpen] = useState(true);
  const [toolsPanelOpen, setToolsPanelOpen] = useState(false);
  const [selectedTrackIndex, setSelectedTrackIndex] = useState(0);
  const [compactWorkspace, setCompactWorkspace] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<"tracks" | "tools">("tracks");
  const [focusMode, setFocusMode] = useState(false);
  const panelsBeforeFocus = useRef<{ tracks: boolean; tools: boolean } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenControlsVisible, setFullscreenControlsVisible] = useState(true);
  const [fullscreenError, setFullscreenError] = useState("");
  const scoreStageRef = useRef<HTMLElement>(null);
  const panelToggleButton = useRef<HTMLButtonElement>(null);
  const fullscreenButtonRef = useRef<HTMLButtonElement>(null);
  const fullscreenControlsRef = useRef<HTMLDivElement>(null);
  const hideControlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const compactMedia = window.matchMedia("(max-width: 1023px)");
    const wideMedia = window.matchMedia("(min-width: 1280px)");
    const syncPanels = () => {
      setCompactWorkspace(compactMedia.matches);
      if (compactMedia.matches) {
        setTracksPanelOpen(false);
        setToolsPanelOpen(false);
      } else {
        setTracksPanelOpen(true);
        setToolsPanelOpen(wideMedia.matches);
      }
    };
    syncPanels();
    compactMedia.addEventListener("change", syncPanels);
    wideMedia.addEventListener("change", syncPanels);
    return () => {
      compactMedia.removeEventListener("change", syncPanels);
      wideMedia.removeEventListener("change", syncPanels);
    };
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
  const selectedTrack = snapshot.tracks.find((track) => track.index === selectedTrackIndex) ?? snapshot.tracks[0] ?? null;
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
  const currentTempo = Math.round((snapshot.tempo || manifest.work.tempo || 120) * snapshot.playbackSpeed);
  const activeSectionId = [...snapshot.sections].reverse().find((section) => section.measure <= snapshot.currentMeasure)?.id;

  const selectViewMode = (value: string) => {
    if (value === "all") actions.showAllTracks();
    if (value === "single" && snapshot.tracks.length) {
      actions.showOnlyTrack(visibleTracks[0]?.index ?? snapshot.tracks[0].index);
    }
  };

  const adjustTempo = (step: -1 | 1) => {
    const baseTempo = snapshot.tempo || manifest.work.tempo || 120;
    actions.setPlaybackSpeed(snapshot.playbackSpeed + step / baseTempo);
  };

  const selectMobilePanel = (panel: "tracks" | "tools") => {
    setMobilePanel(panel);
    setTracksPanelOpen(panel === "tracks");
    setToolsPanelOpen(panel === "tools");
  };

  const toggleMobilePanels = () => {
    if (tracksPanelOpen || toolsPanelOpen) {
      setTracksPanelOpen(false);
      setToolsPanelOpen(false);
      return;
    }
    setTracksPanelOpen(mobilePanel === "tracks");
    setToolsPanelOpen(mobilePanel === "tools");
  };

  return (
    <div data-study={playerMode} onKeyDown={event=>{
      const panel = compactWorkspace ? document.getElementById(tracksPanelOpen ? "workspace-tracks" : toolsPanelOpen ? "workspace-tools" : "") : null;
      if(event.key==="Escape"&&compactWorkspace&&tracksPanelOpen){setTracksPanelOpen(false);panelToggleButton.current?.focus();return}
      if(event.key==="Escape"&&compactWorkspace&&toolsPanelOpen){setToolsPanelOpen(false);panelToggleButton.current?.focus();return}
      if(event.key==="Tab"&&panel){
        const focusable=Array.from(panel.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],select:not([disabled]),input:not([disabled])'));
        const first=focusable[0],last=focusable[focusable.length-1];
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
      }
    }} className="flex h-[100dvh] min-h-0 w-full flex-col overflow-x-clip overflow-y-hidden bg-[#f8f4f0]">
      <header className="relative z-20 grid shrink-0 bg-transparent px-3 py-2 sm:px-4 lg:px-6">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1 lg:gap-x-4">
          <div className="col-span-3 flex min-w-0 items-center gap-2 lg:col-span-1 lg:col-start-1 lg:row-start-1 lg:gap-3">
            <Link
              href="/biblioteca"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#e8dcd5] text-[#6d5146] transition hover:bg-[#f3e8e0] hover:text-[#8d3f21] lg:h-10 lg:w-10"
              title="Volver a la biblioteca"
              aria-label="Volver a la biblioteca"
            >
              <ArrowBackRoundedIcon fontSize="small" />
            </Link>
            <span className="hidden h-11 w-11 shrink-0 place-items-center rounded-md bg-[#efe0d6] text-[#96401f] sm:grid lg:hidden">
              <MusicNoteRoundedIcon />
            </span>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#a3593c] sm:text-[10px] lg:hidden">Contemporáneo / Estudio</p>
              <h1 className="truncate font-serif text-lg font-bold leading-tight text-[#241a17] sm:text-xl lg:text-2xl">{manifest.work.title}{manifest.work.tempo ? <span className="ml-2 whitespace-nowrap font-sans text-xs font-semibold text-[#715b50] sm:text-sm">· {manifest.work.tempo} BPM</span> : null}</h1>
              <p className="hidden truncate text-xs text-[#725f57] lg:block">
                {manifest.work.composer} · {manifest.edition.title}
              </p>
              <p className="truncate text-[10px] text-[#725f57] sm:text-xs lg:hidden">
                {manifest.work.composer} · {manifest.edition.title}
              </p>
            </div>
          </div>
          <div
            role="group"
            aria-label="Vista del reproductor"
            className="col-start-2 row-start-2 inline-flex h-10 w-[min(216px,calc(100vw-8rem))] items-center justify-self-center rounded-full border border-[#d9c3b4] bg-[#f6ece4] p-0.5 shadow-sm lg:col-start-2 lg:row-start-1 lg:w-[216px]"
          >
            <button
              type="button"
              aria-pressed={playerMode === "easy"}
              onClick={() => changePlayerMode("easy")}
              className={
                "h-8 min-w-0 flex-1 whitespace-nowrap rounded-full px-1 text-[10px] font-bold transition sm:px-2 sm:text-xs " +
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
                "h-8 min-w-0 flex-1 whitespace-nowrap rounded-full px-1 text-[10px] font-bold transition sm:px-2 sm:text-xs " +
                (playerMode === "pro"
                  ? "bg-[#201816] text-white shadow-sm"
                  : "text-[#634b40] hover:text-[#201816]")
              }
            >
              Partitura
            </button>
          </div>
          {playerMode === "pro" && compactWorkspace ? <button ref={panelToggleButton} type="button" aria-label={tracksPanelOpen || toolsPanelOpen ? "Cerrar paneles" : "Abrir paneles"} aria-expanded={tracksPanelOpen || toolsPanelOpen} aria-controls={mobilePanel === "tracks" ? "workspace-tracks" : "workspace-tools"} onClick={toggleMobilePanels} className="col-start-1 row-start-2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#ddc9bb] text-[#783317] aria-expanded:bg-[#f7e5d8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a34b2b] lg:hidden">
            <ViewSidebarRoundedIcon fontSize="small" />
          </button> : null}
          <div className="col-start-3 row-start-2 flex justify-self-end lg:col-start-3 lg:row-start-1 lg:gap-2">
            {playerMode === "pro" ? (
              <>
                <Link
                  href={`/obra/${manifest.work.slug}`}
                  aria-label="Ficha editorial"
                  title="Ficha editorial"
                  className="hidden h-10 items-center gap-1.5 rounded-full border border-[#e1d4cc] bg-white px-3 text-xs font-semibold text-[#624b40] transition hover:border-[#bb866c] hover:text-[#8d3f21] lg:inline-flex"
                >
                  <DescriptionOutlinedIcon fontSize="small" />
                  <span>Ficha</span>
                </Link>
              </>
            ) : null}
            {playerMode === "pro" ? <button type="button" onClick={() => {
              if (focusMode) {
                setFocusMode(false);
                const previousPanels = panelsBeforeFocus.current;
                setTracksPanelOpen(compactWorkspace ? false : previousPanels?.tracks ?? true);
                setToolsPanelOpen(compactWorkspace ? false : previousPanels?.tools ?? false);
                panelsBeforeFocus.current = null;
                return;
              }
              panelsBeforeFocus.current = { tracks: tracksPanelOpen, tools: toolsPanelOpen };
              setFocusMode(true);
              setTracksPanelOpen(false);
              setToolsPanelOpen(false);
            }} aria-label={focusMode ? "Salir de concentración" : "Activar concentración"} aria-pressed={focusMode} title={focusMode ? "Salir de concentración" : "Concentración"} className={"inline-flex h-11 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a34b2b] lg:h-9 " + (focusMode ? "border-[#c9947e] bg-[#f5e9e1] text-[#8d3f21]" : "border-[#e1d4cc] bg-white text-[#624b40] hover:border-[#bb866c]")}>
              {focusMode ? <FullscreenExitRoundedIcon fontSize="small" /> : <FullscreenRoundedIcon fontSize="small" />}
              <span className="hidden lg:inline">{focusMode ? "Salir de concentración" : "Concentración"}</span>
            </button> : null}
          </div>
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

      <div aria-hidden={playerMode === "easy"} className={playerMode === "easy" ? "pointer-events-none fixed -left-[3000px] top-0 h-[720px] w-[1000px] overflow-hidden opacity-0 invisible" : "order-2 grid min-h-0 flex-1 gap-3 bg-[#f8f4f0] px-3 py-3 pb-28 transition-[grid-template-columns,gap] duration-300 ease-in-out sm:px-4 sm:py-4 lg:order-none lg:gap-4 lg:px-5 xl:gap-6 xl:px-6 " + (focusMode ? "lg:grid-cols-[minmax(0,1fr)]" : tracksPanelOpen ? (toolsPanelOpen ? "lg:grid-cols-[clamp(212px,18vw,280px)_minmax(0,1fr)_clamp(212px,18vw,280px)]" : "lg:grid-cols-[clamp(212px,18vw,280px)_minmax(0,1fr)_48px]") : (toolsPanelOpen ? "lg:grid-cols-[48px_minmax(0,1fr)_clamp(212px,18vw,280px)]" : "lg:grid-cols-[48px_minmax(0,1fr)_48px]"))}>
        {compactWorkspace && playerMode === "pro" && !focusMode && (tracksPanelOpen || toolsPanelOpen) ? <button type="button" aria-label="Cerrar paneles" onClick={() => { setTracksPanelOpen(false); setToolsPanelOpen(false); panelToggleButton.current?.focus(); }} className="fixed inset-0 z-40 bg-[#241a17]/20 backdrop-blur-[6px] lg:hidden" /> : null}
        {!focusMode && playerMode === "pro" ? <aside id="workspace-tracks" aria-label="Pistas e instrumentos" aria-modal={compactWorkspace && tracksPanelOpen ? true : undefined} role={compactWorkspace && tracksPanelOpen ? "dialog" : undefined} data-has-solo={snapshot.tracks.some((track) => track.solo)} className={"order-2 flex min-h-0 min-w-0 flex-col overflow-hidden border border-[#e5d9d1] bg-[#fffdfb] shadow-[0_8px_24px_rgba(66,43,34,0.06)] transition-[width,transform,opacity] duration-300 ease-in-out lg:order-1 lg:rounded-2xl " + (compactWorkspace ? (tracksPanelOpen ? "fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+7rem)] z-50 max-h-[min(68dvh,580px)] overflow-auto rounded-2xl shadow-2xl backdrop-blur-md lg:static lg:z-auto lg:max-h-none lg:rounded-2xl lg:shadow-[0_8px_24px_rgba(66,43,34,0.06)]" : "hidden lg:flex") : "")}>
          <div className={"flex min-h-[52px] shrink-0 items-center border-b border-[#e7ddd6] " + (tracksPanelOpen ? (compactWorkspace ? "flex-wrap justify-between gap-2 px-3 py-2" : "justify-between gap-1 px-2 py-1") : "flex-col justify-center gap-1 px-1 py-2")}>
            <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
              {tracksPanelOpen ? <div className="min-w-0">
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#30231e]"><QueueMusicRoundedIcon sx={{ fontSize: 17 }} />Pistas / Instrumentos</h2>
                <p className="mt-0.5 text-xs text-[#806e65]">{snapshot.tracks.length} instrumentos · vista y sonido independientes</p>
              </div> : null}
              <button type="button" onClick={() => compactWorkspace ? setTracksPanelOpen(false) : setTracksPanelOpen((open) => !open)} aria-expanded={tracksPanelOpen} aria-label={compactWorkspace ? "Cerrar paneles" : tracksPanelOpen ? "Plegar panel de pistas" : "Abrir panel de pistas"} title={compactWorkspace ? "Cerrar paneles" : tracksPanelOpen ? "Plegar pistas" : "Abrir pistas"} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[#8d3f21] hover:bg-[#f4e7de] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8d3f21]">
                {compactWorkspace ? <CloseRoundedIcon fontSize="small" /> : tracksPanelOpen ? <KeyboardArrowLeftRoundedIcon /> : <><KeyboardArrowRightRoundedIcon /><span className="sr-only">Pistas</span></>}
              </button>
            </div>
            {compactWorkspace && tracksPanelOpen ? <WorkspacePanelSwitcher active="tracks" onSelect={selectMobilePanel} /> : null}
            {!tracksPanelOpen ? <span aria-hidden="true" className="hidden text-[10px] font-semibold tracking-[0.08em] text-[#806e65] [writing-mode:vertical-rl] rotate-180 lg:inline">Pistas</span> : null}
          </div>

          <div aria-hidden={!tracksPanelOpen} className={"flex min-h-0 flex-1 flex-col transition-[opacity,transform,visibility] duration-300 ease-in-out " + (tracksPanelOpen ? "visible translate-x-0 opacity-100" : "invisible pointer-events-none translate-x-1 opacity-0")}>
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
                className="h-9 flex-1 rounded-md border border-[#dfd1c8] bg-white px-2 text-xs font-semibold text-[#654d43] hover:border-[#b97c62]"
              >
                Mostrar todas
              </button>
              <button
                type="button"
                onClick={() => actions.setListeningMode("visible")}
                className="h-9 flex-1 rounded-md border border-[#dfd1c8] bg-white px-2 text-xs font-semibold text-[#654d43] hover:border-[#b97c62]"
              >
                Oír visibles
              </button>
            </div>
          </div>
          </div>
        </aside> : null}

        <section ref={scoreStageRef} aria-label="Área de partitura" onPointerMove={isFullscreen ? showFullscreenControls : undefined} onPointerDown={isFullscreen ? showFullscreenControls : undefined} onFocusCapture={isFullscreen ? showFullscreenControls : undefined} className={"order-1 flex min-h-0 min-w-0 flex-col overflow-hidden bg-[#f8f4f0] lg:order-2 lg:rounded-2xl lg:border lg:border-[#e5d9d1] lg:bg-[#fffdfb] lg:shadow-[0_8px_24px_rgba(66,43,34,0.06)] " + (isFullscreen ? "relative h-full w-full" : "")}>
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

          <div ref={scrollRef} className={"relative min-h-0 flex-1 overflow-auto bg-[#f6efe6] p-3 pb-[176px] sm:p-5 sm:pb-[176px] lg:p-6 lg:pb-[176px] " + (isFullscreen ? "pb-36 sm:pb-32" : "")}>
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
            <div className="mx-auto min-h-full max-w-[1200px] overflow-hidden rounded-2xl border border-[#e1d7cf] bg-white shadow-[0_12px_34px_rgba(83,54,42,0.10)]">
              <div ref={containerRef} className="alphatab-score w-full" />
              {snapshot.credits.length > 0 && <footer className="space-y-1 px-5 pb-7 pt-4 text-center text-xs leading-5 text-[#725f57]">{snapshot.credits.map((credit,i)=><p key={i}>{credit}</p>)}</footer>}
            </div>
          </div>
          {isFullscreen ? <>
            <button type="button" onClick={() => void toggleFullscreen()} aria-label="Salir de pantalla completa" title="Salir de pantalla completa (Esc)" className="absolute right-4 top-4 z-30 inline-flex h-11 items-center gap-2 rounded-full border border-[#e4d5cb] bg-[#fffdfb]/95 px-4 text-sm font-semibold text-[#60483d] shadow-lg shadow-[#54382a]/10 backdrop-blur transition hover:border-[#ba846b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a34b2b]">
              <FullscreenExitRoundedIcon fontSize="small" /><span className="hidden sm:inline">Salir</span>
            </button>
            <div ref={fullscreenControlsRef} onFocus={showFullscreenControls} onBlur={showFullscreenControls} onMouseLeave={showFullscreenControls} className={"absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-20 w-[calc(100%-2rem)] max-w-[700px] -translate-x-1/2 rounded-2xl border border-[#e9ddd5] bg-[#fffdfb]/95 px-3 py-3 text-[#3e2b23] shadow-[0_12px_40px_rgba(48,32,24,0.18)] backdrop-blur-md transition-opacity duration-300 focus-within:pointer-events-auto focus-within:opacity-100 sm:px-5 " + (fullscreenControlsVisible ? "opacity-100" : "pointer-events-none opacity-0")} aria-label="Controles de pantalla completa">
              <div className="flex items-center justify-center gap-2 sm:gap-3">
                <ToolButton label="Volver al inicio" onClick={actions.restart} disabled={!snapshot.isPlayerReady}><ReplayRoundedIcon /></ToolButton>
                <button type="button" aria-label={snapshot.isPlaying ? "Pausar" : "Reproducir"} disabled={!snapshot.isPlayerReady} onClick={actions.playPause} className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-4 border-[#f2e8e0] bg-[#a44724] text-white transition hover:bg-[#843519] disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a34b2b]">{snapshot.isPlaying ? <PauseRoundedIcon /> : <PlayArrowRoundedIcon />}</button>
                <ToolButton label="Detener" onClick={actions.stop} disabled={!snapshot.isPlayerReady}><StopRoundedIcon /></ToolButton>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                <ToolButton label="Reducir zoom" onClick={() => actions.setZoom(snapshot.zoom - 0.05)} disabled={snapshot.phase !== "ready"}><RemoveRoundedIcon /></ToolButton>
                <span className="min-w-10 text-center text-xs font-bold tabular-nums">{Math.round(snapshot.zoom * 100)}%</span>
                <ToolButton label="Aumentar zoom" onClick={() => actions.setZoom(snapshot.zoom + 0.05)} disabled={snapshot.phase !== "ready"}><AddRoundedIcon /></ToolButton>
                <label className="ml-1 flex items-center gap-1 text-xs font-semibold"><span className="sr-only">Velocidad en pantalla completa</span><SpeedRoundedIcon fontSize="small" /><select value={snapshot.playbackSpeed} onChange={(event) => actions.setPlaybackSpeed(Number(event.target.value))} className="h-10 rounded-lg border border-[#e4d8d0] bg-white px-2 text-xs">{[0.5, 0.75, 1, 1.25, 1.5].map(speed => <option key={speed} value={speed}>{String(speed).replace(".", ",")}×</option>)}</select></label>
              </div>
              <div className="mt-2 grid grid-cols-[38px_1fr_38px] items-center gap-2 text-[11px] font-semibold tabular-nums text-[#806b60]"><span>{formatTime(snapshot.positionMs)}</span><input aria-label="Posición de reproducción en pantalla completa" type="range" min="0" max={Math.max(snapshot.durationMs, 1)} step="50" value={Math.min(snapshot.positionMs, Math.max(snapshot.durationMs, 1))} disabled={!snapshot.isPlayerReady} onChange={(event) => actions.seek(Number(event.target.value))} className="w-full accent-[#9a4525]" /><span className="text-right">{formatTime(snapshot.durationMs)}</span></div>
            </div>
          </> : null}
        </section>

        {!focusMode && playerMode === "pro" ? <aside id="workspace-tools" aria-label="Partes y ajustes" aria-modal={compactWorkspace && toolsPanelOpen ? true : undefined} role={compactWorkspace && toolsPanelOpen ? "dialog" : undefined} className={"order-3 flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-[#e5d9d1] bg-[#fffdfb] shadow-[0_8px_24px_rgba(66,43,34,0.06)] transition-[width,transform,opacity] duration-300 ease-in-out lg:order-3 " + (compactWorkspace ? (toolsPanelOpen ? "fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+7rem)] z-50 max-h-[min(68dvh,580px)] shadow-2xl backdrop-blur-md lg:static lg:z-auto lg:max-h-none lg:shadow-[0_8px_24px_rgba(66,43,34,0.06)]" : "hidden lg:flex") : "")}>
          <div className={"flex min-h-[52px] shrink-0 items-center border-b border-[#eee4dd] " + (toolsPanelOpen ? (compactWorkspace ? "flex-wrap justify-between gap-2 px-3 py-2" : "justify-between gap-2 px-3") : "flex-col justify-center gap-1 py-2")}>
            <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
              {toolsPanelOpen ? <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#30231e]"><TuneRoundedIcon sx={{ fontSize: 17 }} />Partes y Ajustes</h2> : null}
              <button type="button" onClick={() => compactWorkspace ? setToolsPanelOpen(false) : setToolsPanelOpen((open) => !open)} aria-expanded={toolsPanelOpen} aria-label={compactWorkspace ? "Cerrar paneles" : toolsPanelOpen ? "Plegar menú de partes y ajustes" : "Abrir menú de partes y ajustes"} title={compactWorkspace ? "Cerrar paneles" : toolsPanelOpen ? "Plegar menú" : "Abrir menú"} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[#8d3f21] hover:bg-[#f4e7de] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8d3f21]">
                {compactWorkspace ? <CloseRoundedIcon fontSize="small" /> : toolsPanelOpen ? <KeyboardArrowRightRoundedIcon /> : <><KeyboardArrowLeftRoundedIcon /><span className="sr-only">Partes y Ajustes</span></>}
              </button>
            </div>
            {compactWorkspace && toolsPanelOpen ? <WorkspacePanelSwitcher active="tools" onSelect={selectMobilePanel} /> : null}
            {!toolsPanelOpen ? <span aria-hidden="true" className="hidden text-[10px] font-semibold tracking-[0.08em] text-[#806e65] [writing-mode:vertical-rl] lg:inline">Partes y ajustes</span> : null}
          </div>

          <div aria-hidden={!toolsPanelOpen} className={"min-h-0 flex-1 divide-y divide-[#eee4dd] overflow-y-auto transition-[opacity,transform,visibility] duration-300 ease-in-out " + (toolsPanelOpen ? "visible translate-x-0 opacity-100" : "invisible pointer-events-none -translate-x-1 opacity-0")}>
            <section className="p-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-bold text-[#30231e]">Sección / Partes</h3>
                <span className="text-[10px] font-semibold text-[#806e65]">{visibleTracks.length} de {snapshot.tracks.length} partes</span>
              </div>
              {snapshot.sections.length ? (
                <div className="mt-2 space-y-1">
                  {snapshot.sections.map((section) => (
                    <button
                      key={section.id}
                      type="button"
                      aria-current={section.id === activeSectionId ? "step" : undefined}
                      onClick={() => {
                        actions.seekToTick(section.tick);
                        if (!snapshot.isPlaying) actions.playPause();
                      }}
                      className={"flex min-h-8 w-full items-center justify-between gap-2 rounded-md px-2 text-left text-[11px] transition " + (section.id === activeSectionId ? "bg-[#f4e7de] font-bold text-[#8d3f21]" : "text-[#493a34] hover:bg-[#f8f1ec]")}
                    >
                      <span className="truncate">{section.measure}. {section.label}</span>
                      <PlayArrowRoundedIcon sx={{ fontSize: 16 }} />
                    </button>
                  ))}
                </div>
              ) : <p className="mt-2 text-[11px] leading-4 text-[#806e65]">Esta partitura no contiene secciones marcadas.</p>}
            </section>

            <section className="space-y-2.5 p-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#30231e]">Instrumento / Pista</h3>
                {selectedTrack ? <span className="max-w-20 truncate text-[10px] text-[#806e65]">{selectedTrack.instrument}</span> : null}
              </div>
              <label className="block">
                <span className="sr-only">Seleccionar instrumento o pista</span>
                <select value={selectedTrack ? String(selectedTrack.index) : ""} onChange={(event) => setSelectedTrackIndex(Number(event.target.value))} disabled={!selectedTrack} className="h-9 w-full rounded-md border border-[#e2d6ce] bg-white px-2 text-xs font-semibold text-[#392923] focus:border-[#9a5032] focus:outline-none">
                  {snapshot.tracks.map((track) => <option key={track.index} value={track.index}>{track.name}{track.index === selectedTrackIndex ? " (Seleccionado)" : ""}</option>)}
                </select>
              </label>
              {selectedTrack ? <>
                <div className="flex items-center justify-between gap-1">
                  <ToolButton compact label={selectedTrack.solo ? "Desactivar solo" : "Escuchar solo"} active={selectedTrack.solo} onClick={() => actions.toggleTrackSolo(selectedTrack.index)}><HeadphonesRoundedIcon /></ToolButton>
                  <ToolButton compact label={selectedTrack.muted ? "Activar sonido" : "Silenciar"} active={selectedTrack.muted} onClick={() => actions.toggleTrackMute(selectedTrack.index)}>{selectedTrack.muted ? <VolumeOffRoundedIcon /> : <VolumeUpRoundedIcon />}</ToolButton>
                  <ToolButton compact label={selectedTrack.visible ? "Ocultar parte" : "Mostrar parte"} active={selectedTrack.visible} onClick={() => actions.setTrackVisible(selectedTrack.index, !selectedTrack.visible)}>{selectedTrack.visible ? <VisibilityRoundedIcon /> : <VisibilityOffRoundedIcon />}</ToolButton>
                  <ToolButton compact label="Mostrar solo esta parte" onClick={() => actions.showOnlyTrack(selectedTrack.index)}><FilterCenterFocusRoundedIcon /></ToolButton>
                </div>
                <label className="block text-[10px] font-medium text-[#806e65]">
                  Volumen · {Math.round(selectedTrack.volume * 100)}%
                  <input aria-label={"Volumen de " + selectedTrack.name} type="range" min="0" max="1.5" step="0.05" value={selectedTrack.volume} onChange={(event) => actions.setTrackVolume(selectedTrack.index, Number(event.target.value))} className="mt-1 h-5 w-full accent-[#9a4525]" />
                </label>
              </> : <p className="text-[11px] text-[#806e65]">Analizando instrumentos…</p>}
            </section>

            <section className="space-y-2.5 p-3">
              <h3 className="text-xs font-bold text-[#30231e]">Visualización y Ajustes</h3>
              <ControlSelect label="Edición" value={manifest.edition.id} disabled={editionLoading} onChange={onEditionChange}>
                {manifest.availableEditions.map((edition) => <option key={edition.id} value={edition.id}>{edition.title} · {edition.instrument}</option>)}
              </ControlSelect>
              <label className="block">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-[#806d64]">Modo de lectura</span>
                <select value={snapshot.layoutMode} onChange={(event) => void actions.setLayoutMode(event.target.value as "page" | "continuous")} className="h-9 w-full rounded-md border border-[#e2d6ce] bg-white px-2 text-xs font-semibold text-[#392923]">
                  <option value="continuous">Continua</option>
                  <option value="page">Páginas</option>
                </select>
              </label>
              <label className="block text-[10px] font-medium text-[#806e65]">
                Tamaño de notas · {Math.round(snapshot.zoom * 100)}%
                <input aria-label="Tamaño de notas" type="range" min="0.55" max="1.3" step="0.05" value={snapshot.zoom} onChange={(event) => actions.setZoom(Number(event.target.value))} className="mt-1 h-5 w-full accent-[#9a4525]" />
              </label>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#604b42]">Transposición · {snapshot.transposeSemitones > 0 ? "+" : ""}{snapshot.transposeSemitones} semitonos</span>
                <div className="flex gap-1">
                  <ToolButton compact label="Bajar un semitono" onClick={() => actions.setTranspose(snapshot.transposeSemitones - 1)}><RemoveRoundedIcon /></ToolButton>
                  <ToolButton compact label="Subir un semitono" onClick={() => actions.setTranspose(snapshot.transposeSemitones + 1)}><AddRoundedIcon /></ToolButton>
                </div>
              </div>
              <ControlSelect label="Partes visibles" value={viewMode} onChange={selectViewMode}>
                <option value="all">Partitura completa</option>
                <option value="single">Una parte</option>
                <option value="custom">Personalizada</option>
              </ControlSelect>
              <ControlSelect label="Escuchar" value={snapshot.listeningMode} onChange={(value) => actions.setListeningMode(value as "all" | "visible" | "custom")}>
                <option value="all">Todos los instrumentos</option>
                <option value="visible">Solo partes visibles</option>
                <option value="custom">Mezcla personalizada</option>
              </ControlSelect>
              <button ref={fullscreenButtonRef} type="button" onClick={() => void toggleFullscreen()} aria-label="Abrir partitura en pantalla completa" title="Pantalla completa" className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-[#e4d8d0] bg-white px-2 text-xs font-semibold text-[#49362f] transition hover:border-[#ad674d] hover:text-[#8d3f21] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a34b2b]">
                <FullscreenRoundedIcon fontSize="small" />Pantalla completa
              </button>
              {fullscreenError ? <p role="status" className="text-[11px] text-[#9a3e27]">{fullscreenError}</p> : null}
            </section>

            <details className="p-3">
              <summary className="cursor-pointer text-xs font-bold text-[#30231e]">Opciones adicionales</summary>
              <div className="mt-3 space-y-3 text-xs">
                <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                  <span className="rounded-full border border-[#e1d4cc] bg-white px-2.5 py-1 text-[#4f3d36]">{manifest.capabilities.canPlayFull ? "Edición completa" : "Vista previa"}</span>
                  <span className="rounded-full bg-[#f1e5dd] px-2.5 py-1 text-[#7f472f]">{manifest.viewer.displayName}</span>
                </div>
                <Link href={`/obra/${manifest.work.slug}`} className="inline-flex min-h-8 items-center font-bold text-[#8d3f21] hover:underline">Ficha editorial →</Link>
                <dl className="space-y-1.5">
                  <div className="flex justify-between gap-3"><dt className="text-[#806e65]">Formato</dt><dd className="font-bold uppercase text-[#3d2d27]">{manifest.scoreVersion.sourceFormat}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#806e65]">Edición</dt><dd className="text-right font-bold text-[#3d2d27]">{manifest.edition.instrument}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#806e65]">Motor</dt><dd className="text-right font-bold text-[#3d2d27]">{snapshot.soundFontLabel} ({Math.round(snapshot.soundFontProgress * 100)}%)</dd></div>
                </dl>
                {manifest.downloads?.length ? <div className="space-y-1.5 border-t border-[#e7ddd6] pt-3">
                  <h4 className="font-bold text-[#30231e]">Material adjunto</h4>
                  {manifest.downloads.map((item) => <button key={item.id} type="button" disabled={!item.allowed} onClick={async () => {
                    const res = await fetch(`/api/studio/assets/${encodeURIComponent(item.id)}/access-url?disposition=attachment`);
                    const payload = await res.json();
                    if (res.ok && payload.url) window.location.assign(payload.url);
                  }} title={item.allowed ? `Descargar ${item.originalName}` : "Requiere sesión o membresía activa"} className="flex min-h-8 w-full items-center justify-between rounded-md border border-[#dfd1c8] bg-white px-2 text-left font-semibold text-[#4f3d36] hover:border-[#8d3f21] disabled:opacity-50">
                    <span className="truncate uppercase">{item.kind}</span><DownloadRoundedIcon sx={{ fontSize: 15 }} />
                  </button>)}
                </div> : null}
                {manifest.limitation ? <div className="rounded-md border border-[#d7b5a2] bg-[#fff8f2] p-2.5">
                  <p className="leading-4 text-[#6d4635]">{manifest.limitation.reason}</p>
                  {manifest.work.priceCents ? <button type="button" onClick={() => void buySingleWork()} className="mt-2 inline-flex min-h-8 w-full items-center justify-center gap-1 rounded-md bg-[#8d3f21] px-2 font-bold text-white hover:bg-[#733217]">
                    <ShoppingBagOutlinedIcon sx={{ fontSize: 14 }} />{`Comprar ($${(manifest.work.priceCents / 100).toFixed(2)})`}
                  </button> : null}
                  <Link href="/pricing" className="mt-2 inline-flex font-bold text-[#8d3f21] hover:underline">Ver membresías Plus / Pro</Link>
                </div> : null}
              </div>
            </details>
            {manifest.viewer.status === "authenticated" ? <details className="border-t border-[#eee4dd] p-3">
              <summary className="cursor-pointer text-xs font-bold text-[#30231e]">Mi estudio · notas y repeticiones</summary>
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
            </details> : null}
          </div>
        </aside> : null}
      </div>

      <section aria-label="Controles de reproducción" className="ct-transport fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-30 grid min-h-[82px] w-[calc(100%-1.5rem)] max-w-[1120px] -translate-x-1/2 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2 gap-y-2 rounded-[22px] border border-[#443b3a] bg-[#211d1d]/95 px-3 py-2.5 text-[#f4ece8] shadow-[0_16px_42px_rgba(24,17,15,0.3)] backdrop-blur-xl sm:gap-3 sm:px-4 sm:py-3">
        <div className="col-start-1 row-start-3 flex min-w-0 items-center justify-self-start gap-1 lg:row-start-1 lg:gap-2">
          <details name="workspace-playback-popover" className="relative">
            <summary aria-label="Opciones de metrónomo" title="Opciones de metrónomo" data-active={snapshot.metronomeEnabled ? "true" : undefined} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#514744] bg-[#302b2a] text-[#f4ece8] transition hover:border-[#b96845] hover:bg-[#403634]">
              <GraphicEqRoundedIcon />
            </summary>
            <div role="group" aria-label="Controles del metrónomo" className="fixed bottom-full left-3 z-[60] mb-3 w-[min(20rem,calc(100vw-48px))] space-y-3 rounded-2xl border border-[#514744] bg-[#211d1d] p-3 text-[#f4ece8] shadow-[0_16px_42px_rgba(24,17,15,0.38)]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold">Metrónomo</h3>
                <span className="text-[11px] text-[#c1b3ac]">{snapshot.beatsPerBar}/{snapshot.beatDenominator}</span>
              </div>
              <div className="grid grid-cols-[36px_1fr_36px] items-center gap-2">
                <ToolButton compact label="Bajar un BPM" disabled={snapshot.playbackSpeed <= 0.5} onClick={() => adjustTempo(-1)}><RemoveRoundedIcon /></ToolButton>
                <span className="text-center text-sm font-bold tabular-nums">{currentTempo} BPM</span>
                <ToolButton compact label="Subir un BPM" disabled={snapshot.playbackSpeed >= 1.5} onClick={() => adjustTempo(1)}><AddRoundedIcon /></ToolButton>
              </div>
              <button type="button" aria-pressed={snapshot.metronomeEnabled} onClick={actions.toggleMetronome} className={"flex min-h-9 w-full items-center justify-between rounded-md border px-2.5 text-xs font-semibold transition " + (snapshot.metronomeEnabled ? "border-[#cf7953] bg-[#8d3f21] text-white" : "border-[#514744] bg-[#302b2a] text-[#f4ece8] hover:border-[#b96845]")}>
                <span className="flex items-center gap-2"><GraphicEqRoundedIcon fontSize="small" />Metrónomo</span>
                <span>{snapshot.metronomeEnabled ? "Activo" : "Inactivo"}</span>
              </button>
              <label className="block text-[10px] font-medium text-[#c1b3ac]">
                Volumen del pulso
                <input aria-label="Volumen del metrónomo" type="range" min="0" max="3" step="0.05" value={snapshot.metronomeEnabled ? snapshot.metronomeVolume : 0} onChange={(event) => actions.setMetronomeVolume(Number(event.target.value))} className="mt-1 h-5 w-full accent-[#df8051]" />
              </label>
              <button type="button" aria-pressed={snapshot.countInEnabled} onClick={actions.toggleCountIn} className={"flex min-h-9 w-full items-center justify-between rounded-md border px-2.5 text-xs font-semibold transition " + (snapshot.countInEnabled ? "border-[#cf7953] bg-[#8d3f21] text-white" : "border-[#514744] bg-[#302b2a] text-[#f4ece8] hover:border-[#b96845]")}>
                <span className="flex items-center gap-2"><TimerOutlinedIcon fontSize="small" />Cuenta previa</span>
                <span>{snapshot.countInEnabled ? "Activa" : "Inactiva"}</span>
              </button>
              <button type="button" onClick={actions.stop} disabled={!snapshot.isPlayerReady} className="flex min-h-9 w-full items-center gap-2 rounded-md border border-[#514744] bg-[#302b2a] px-2.5 text-xs font-semibold transition hover:border-[#b96845] disabled:cursor-not-allowed disabled:opacity-35">
                <StopRoundedIcon fontSize="small" />Detener reproducción
              </button>
            </div>
          </details>
          <span className="hidden whitespace-nowrap text-[11px] font-semibold tabular-nums text-[#c1b3ac] lg:inline">{currentTempo} BPM</span>
        </div>

        <div className="col-span-3 row-start-1 flex items-center justify-self-center gap-2 lg:col-start-2 lg:col-span-1">
          <ToolButton round label="Volver al inicio" onClick={actions.restart} disabled={!snapshot.isPlayerReady}>
            <ReplayRoundedIcon />
          </ToolButton>
          <button
            type="button"
            aria-label={snapshot.isPlaying ? "Pausar" : "Reproducir"}
            disabled={!snapshot.isPlayerReady}
            onClick={actions.playPause}
            className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-4 border-[#5e453b] bg-[#bb5930] text-white shadow-[0_4px_12px_rgba(132,53,25,0.25)] transition hover:bg-[#d06a3e] disabled:opacity-40"
          >
            {snapshot.isPlaying ? <PauseRoundedIcon /> : <PlayArrowRoundedIcon />}
          </button>
          <ToolButton round label="Repetir" active={snapshot.looping} onClick={actions.toggleLooping} disabled={!snapshot.isPlayerReady}>
            <LoopRoundedIcon />
          </ToolButton>
        </div>

        <div className="col-span-3 row-start-2 mx-0 grid w-full min-w-0 grid-cols-[36px_minmax(0,1fr)_36px] items-center gap-2 text-[10px] font-semibold tabular-nums text-[#c1b3ac] lg:col-span-full">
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
            className="w-full accent-[#df8051]"
          />
          <span className="text-right">{formatTime(snapshot.durationMs)}</span>
        </div>

        <div className="col-start-3 row-start-3 flex h-10 min-w-0 items-center justify-self-end gap-1 lg:col-start-3 lg:row-start-1 lg:gap-2">
          <label className="inline-flex h-10 items-center gap-1 rounded-full border border-[#514744] bg-[#302b2a] px-1.5 text-[#c1b3ac]">
            <SpeedRoundedIcon fontSize="small" />
            <select
              aria-label="Velocidad"
              value={snapshot.playbackSpeed}
              onChange={(event) => actions.setPlaybackSpeed(Number(event.target.value))}
              className="h-8 w-12 bg-transparent text-xs font-bold text-[#f4ece8] outline-none lg:w-[3.5rem]"
            >
              {[0.5, 0.75, 1, 1.25, 1.5].map(speed => (
                <option key={speed} value={speed}>{String(speed).replace(".", ",")}×</option>
              ))}
            </select>
          </label>
          <MasterVolume compact value={snapshot.masterVolume} onChange={actions.setMasterVolume} />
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
