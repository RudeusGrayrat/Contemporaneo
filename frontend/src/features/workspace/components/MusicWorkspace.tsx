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
import HeadphonesRoundedIcon from "@mui/icons-material/HeadphonesRounded";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import QueueMusicRoundedIcon from "@mui/icons-material/QueueMusicRounded";

import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import ViewSidebarRoundedIcon from "@mui/icons-material/ViewSidebarRounded";
import VolumeOffRoundedIcon from "@mui/icons-material/VolumeOffRounded";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { NotationMode, PlayerTrack } from "../player/AlphaTabPlayerController";
import { useAlphaTabPlayer } from "../player/useAlphaTabPlayer";
import type { PlaybackManifest } from "../types";
import BeginnerVisualGuide from "./BeginnerVisualGuide";
import InstrumentIcon from "./InstrumentIcon";
import { family } from "./instrumentFamily";
import ZoomInRoundedIcon from "@mui/icons-material/ZoomInRounded";
import ZoomOutRoundedIcon from "@mui/icons-material/ZoomOutRounded";
import { initialPlayerSnapshot } from "../player/AlphaTabPlayerController";
import PartPicker from "./PartPicker";
import PlaybackBar from "./PlaybackBar";
import InteractiveStage, { Thumbnail, useStageView } from "../stage/InteractiveStage";
import styles from "./workspace.module.css";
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
    <label>
      {label}
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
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
  illustrated,
  track,
  hasSolo,
  onVisible,
  onOnly,
  onMute,
  onSolo,
  onVolume,
}: {
  illustrated: boolean;
  track: PlayerTrack;
  hasSolo: boolean;
  onVisible: () => void;
  onOnly: () => void;
  onMute: () => void;
  onSolo: () => void;
  onVolume: (value: number) => void;
}) {
  const isBbClarinet = /^Clarinete en Si bemol$/i.test(track.name.replace(/\u00a0/g, " "));
  const displayName = isBbClarinet ? "Clarinete" : track.name.replace(/^Violin\b/, "Violín").replace(/\u00a0/g, " ");
  const instrumentDetail = isBbClarinet ? `${track.instrument} · Si♭` : track.instrument;

  const silent = track.muted || track.volume === 0;
  return (
    <article data-active={hasSolo ? track.solo : track.visible && !silent} className={styles.track}>
      <strong>
        {illustrated ? <span className={styles.portrait}><Thumbnail track={track} kind={family(track)} /></span> : <InstrumentIcon kind={family(track)} />}
        <span title={instrumentDetail + (track.supportsTablature ? " · tablatura" : "")}>{displayName}</span>
      </strong>
      <button type="button" onClick={onOnly} aria-label={"Mostrar solo la pista de " + displayName}>
        <FilterCenterFocusRoundedIcon fontSize="small" />
      </button>
      <button type="button" onClick={onVisible} aria-pressed={track.visible} aria-label={(track.visible ? "Ocultar pista de " : "Mostrar pista de ") + displayName}>
        {track.visible ? <VisibilityRoundedIcon fontSize="small" /> : <VisibilityOffRoundedIcon fontSize="small" />}
      </button>
      <div className={styles.rowVolume}>
      <input aria-label={"Volumen de " + displayName} type="range" min="0" max="1.5" step="0.05"
        value={track.volume} aria-valuetext={Math.round(track.volume * 100) + "%"}
        title={Math.round(track.volume * 100) + "%"} onChange={event => onVolume(Number(event.target.value))} />
      {illustrated && <span aria-hidden="true">{Math.round(track.volume * 100)}%</span>}
      </div>
      <button type="button" onClick={onSolo} aria-pressed={track.solo} aria-label={(track.solo ? "Restaurar mezcla anterior de " : "Escuchar solo ") + displayName}>
        <HeadphonesRoundedIcon fontSize="small" />
      </button>
      <button type="button" onClick={onMute} aria-label={(silent ? "Activar sonido de " : "Silenciar ") + displayName} aria-pressed={silent}>
        {silent ? <VolumeOffRoundedIcon fontSize="small" /> : <VolumeUpRoundedIcon fontSize="small" />}
      </button>
    </article>
  );
}

const stageClass = "order-1 flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-[#e5d9d1] bg-[#fffdfb] shadow-[0_8px_24px_rgba(66,43,34,0.06)] lg:order-2";

function WorkspacePlayer({
  manifest,
  editionLoading,
  onEditionChange,
}: {
  manifest: PlaybackManifest;
  editionLoading: boolean;
  onEditionChange: (editionId: string) => void;
}) {
  const { containerRef, scrollRef, snapshot, getPreciseClock, actions } = useAlphaTabPlayer(
    manifest.source.url,
    manifest.work.title,
    manifest.work.composer,
  );
  const [playerMode, setPlayerMode] = useState<PlayerUiMode>(() => {
    const fromCookie = readPlayerModeCookie();
    if (fromCookie) return fromCookie;
    return manifest.viewer.experienceLevel === "professional" ? "pro" : "easy";
  });
  const stageView = useStageView();
  const router = useRouter();
  const [localAudio, setLocalAudio] = useState<{ url: string; name: string; volume: number; synthBackup: number | null } | null>(null);
  const localAudioRef = useRef<HTMLAudioElement>(null);
  const lastAudioSyncRef = useRef<number>(0);

  useEffect(() => {
    const url = localAudio?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [localAudio?.url]);

  useEffect(() => {
    const el = localAudioRef.current;
    if (!el || !localAudio) return;
    el.volume = Math.max(0, Math.min(1, localAudio.volume));
    el.playbackRate = snapshot.playbackSpeed;
    const targetSec = Math.max(0, snapshot.positionMs / 1000);
    const now = performance.now();
    if (Math.abs(el.currentTime - targetSec) > 0.25 && now - lastAudioSyncRef.current > 180) {
      lastAudioSyncRef.current = now;
      try { el.currentTime = targetSec; } catch {}
    }
    if (snapshot.isPlaying && !snapshot.countInBeat) {
      if (el.paused) void el.play().catch(() => {});
    } else if (!el.paused) {
      el.pause();
    }
  }, [localAudio, snapshot.isPlaying, snapshot.countInBeat, snapshot.positionMs, snapshot.playbackSpeed]);
  const panelPreference = useCallback((panel: "tracks" | "tools", fallback: boolean) => {
    try {
      const value = sessionStorage.getItem("workspace." + playerMode + "." + panel);
      if (value !== null) return value === "open";
    } catch {}
    return fallback;
  }, [playerMode]);

  function toggleDesktopPanel(panel: "tracks" | "tools") {
    const open = panel === "tracks" ? !tracksPanelOpen : !toolsPanelOpen;
    if (panel === "tracks") setTracksPanelOpen(open);
    else setToolsPanelOpen(open);
    try { sessionStorage.setItem("workspace." + playerMode + "." + panel, open ? "open" : "closed"); } catch {}
  }

  const [tracksPanelOpen, setTracksPanelOpen] = useState(
    () => playerMode === "pro" && typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches,
  );
  const [toolsPanelOpen, setToolsPanelOpen] = useState(
    () => playerMode === "pro" && typeof window !== "undefined" && window.matchMedia("(min-width: 1280px)").matches,
  );
  const [compactWorkspace, setCompactWorkspace] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches);
  const [mobilePanel, setMobilePanel] = useState<"tracks" | "tools">("tracks");
  const [night, setNight] = useState(() => {
    try { return localStorage.getItem("workspace.ambience") === "night"; }
    catch { return false; }
  });
  function toggleNight() {
    setNight(!night);
    try { localStorage.setItem("workspace.ambience", night ? "day" : "night"); }
    catch { /* El ambiente permanece activo en esta sesión. */ }
  }
  const [focusMode, setFocusMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const playPauseRef = useRef(actions.playPause);
  const wasFullscreen = useRef(false);
  const exitButtonRef = useRef<HTMLButtonElement>(null);
  const panelToggleButton = useRef<HTMLButtonElement>(null);
  const fullscreenButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    playPauseRef.current = actions.playPause;
  }, [actions.playPause]);

  useEffect(() => {
    function togglePlayback(event: KeyboardEvent) {
      if (event.code !== "Space" || event.repeat || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      if (target instanceof Element && target.closest(
        "button, a[href], input, select, textarea, summary, [role='button'], [role='switch'], [role='slider'], [contenteditable]:not([contenteditable='false'])",
      )) return;
      event.preventDefault();
      playPauseRef.current();
    }

    document.addEventListener("keydown", togglePlayback);
    return () => document.removeEventListener("keydown", togglePlayback);
  }, []);

  useEffect(() => {
    const compactMedia = window.matchMedia("(max-width: 1023px)");
    const wideMedia = window.matchMedia("(min-width: 1280px)");
    const syncPanels = () => {
      setCompactWorkspace(compactMedia.matches);
      if (compactMedia.matches) {
        setTracksPanelOpen(false);
        setToolsPanelOpen(false);
      } else {
        setTracksPanelOpen(panelPreference("tracks", playerMode === "pro"));
        setToolsPanelOpen(panelPreference("tools", playerMode === "pro" && wideMedia.matches));
      }
    };
    syncPanels();
    compactMedia.addEventListener("change", syncPanels);
    wideMedia.addEventListener("change", syncPanels);
    return () => {
      compactMedia.removeEventListener("change", syncPanels);
      wideMedia.removeEventListener("change", syncPanels);
    };
  }, [playerMode, panelPreference]);

  useEffect(() => {
    if (!compactWorkspace || (!tracksPanelOpen && !toolsPanelOpen)) return;
    const panelId = tracksPanelOpen ? "workspace-tracks" : "workspace-tools";
    const frame = requestAnimationFrame(() => {
      document.getElementById(panelId)?.querySelector<HTMLElement>("button, select, input")?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [compactWorkspace, tracksPanelOpen, toolsPanelOpen]);

  useEffect(() => {
    if (compactWorkspace || (!tracksPanelOpen && !toolsPanelOpen)) return;
    const tracksPanel = document.getElementById("workspace-tracks");
    const toolsPanel = document.getElementById("workspace-tools");
    function closeOutside(event: PointerEvent) {
      if (!(event.target instanceof Node)) return;
      if (tracksPanelOpen && !tracksPanel?.contains(event.target)) {
        setTracksPanelOpen(false);
        try { sessionStorage.setItem("workspace." + playerMode + ".tracks", "closed"); } catch {}
      }
      if (toolsPanelOpen && !toolsPanel?.contains(event.target)) {
        setToolsPanelOpen(false);
        try { sessionStorage.setItem("workspace." + playerMode + ".tools", "closed"); } catch {}
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [compactWorkspace, playerMode, tracksPanelOpen, toolsPanelOpen]);

  useEffect(() => {
    const root = workspaceRef.current;
    function syncFullscreen() {
      setIsFullscreen(document.fullscreenElement === root);
    }
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  useEffect(() => {
    if (isFullscreen) exitButtonRef.current?.focus({ preventScroll: true });
    else if (wasFullscreen.current) fullscreenButtonRef.current?.focus({ preventScroll: true });
    wasFullscreen.current = isFullscreen;
  }, [isFullscreen]);

  async function toggleFullscreen() {
    const root = workspaceRef.current;
    if (!root) return;
    if (isFullscreen) {
      if (document.fullscreenElement === root) await document.exitFullscreen();
      else setIsFullscreen(false);
      return;
    }
    if (document.fullscreenEnabled && root.requestFullscreen) {
      try {
        await root.requestFullscreen();
        return;
      } catch {
        // Mobile browsers and embedded pages may only allow in-page focus.
      }
    }
    setIsFullscreen(true);
  }

  const exitButton = isFullscreen ? (
    <button type="button" ref={exitButtonRef} className={styles.exit} onClick={() => void toggleFullscreen()}
      aria-label="Salir de pantalla completa" title="Salir de pantalla completa (Esc)">
      <FullscreenExitRoundedIcon fontSize="small" />
    </button>
  ) : null;

  const video = manifest.work.youtubeUrl;
  const guideVideo = video && /^https:\/\/www\.youtube(?:-nocookie)?\.com\/embed\/[\w-]{6,15}$/.test(video) ? video : null;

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

  const activeSectionId = [...snapshot.sections].reverse().find((section) => section.measure <= snapshot.currentMeasure)?.id;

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
    <div ref={workspaceRef} data-study={playerMode} data-theme={playerMode === "easy" && night ? "night" : "day"} data-fullscreen={isFullscreen} onKeyDown={event=>{
      if (event.key === "Escape" && isFullscreen && !document.fullscreenElement) {
        setIsFullscreen(false);
        return;
      }
      const panel = compactWorkspace ? document.getElementById(tracksPanelOpen ? "workspace-tracks" : toolsPanelOpen ? "workspace-tools" : "") : null;
      if(event.key==="Escape"&&compactWorkspace&&tracksPanelOpen){setTracksPanelOpen(false);panelToggleButton.current?.focus();return}
      if(event.key==="Escape"&&compactWorkspace&&toolsPanelOpen){setToolsPanelOpen(false);panelToggleButton.current?.focus();return}
      if(event.key==="Tab"&&panel){
        const focusable=Array.from(panel.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],select:not([disabled]),input:not([disabled])'));
        const first=focusable[0],last=focusable[focusable.length-1];
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
      }
    }} className={styles.shell + " flex h-[100dvh] min-h-0 w-full flex-col overflow-x-clip overflow-y-hidden bg-[#f8f4f0]"}>
      <header className={styles.header}>
        <div className={styles.identity}>
          <Link href="/biblioteca" aria-label="Volver a la biblioteca"><ArrowBackRoundedIcon fontSize="small" /></Link>
          <h1 title={manifest.work.title + " · " + manifest.work.composer + " · " + manifest.edition.title}>
            {manifest.work.title}
          </h1>
        </div>
        <div role="group" aria-label="Vista del reproductor" className={styles.modes}>
          <button type="button" aria-pressed={playerMode === "easy"} onClick={() => changePlayerMode("easy")}>Instrumentos</button>
          <button type="button" aria-pressed={playerMode === "pro"} onClick={() => changePlayerMode("pro")}>Partitura</button>
        </div>
        <div className={styles.actions}>
          <Link href={`/obra/${manifest.work.slug}`} aria-label="Ficha editorial">
            <DescriptionOutlinedIcon fontSize="small" /><span>Ficha</span>
          </Link>
          {compactWorkspace ? (
            <button ref={panelToggleButton} type="button" aria-label={tracksPanelOpen || toolsPanelOpen ? "Cerrar paneles" : "Abrir paneles"}
              aria-expanded={tracksPanelOpen || toolsPanelOpen} aria-controls={mobilePanel === "tracks" ? "workspace-tracks" : "workspace-tools"} onClick={toggleMobilePanels}>
              <ViewSidebarRoundedIcon fontSize="small" />
            </button>
          ) : (
            <button type="button" onClick={() => setFocusMode(!focusMode)} aria-label={focusMode ? "Mostrar paneles" : "Ocultar paneles"}
              aria-pressed={focusMode}>
              <ViewSidebarRoundedIcon fontSize="small" /><span>{focusMode ? "Mostrar paneles" : "Concentración"}</span>
            </button>
          )}
          {playerMode === "easy" && <button type="button" aria-label="Modo noche" aria-pressed={night} onClick={toggleNight}
            title={night ? "Cambiar al estudio de día" : "Cambiar al teatro de noche"}>
            {night ? <LightModeOutlinedIcon fontSize="small" /> : <DarkModeOutlinedIcon fontSize="small" />}
            <span>{night ? "Día" : "Noche"}</span>
          </button>}
          <button ref={fullscreenButtonRef} type="button" aria-label="Pantalla completa" onClick={() => void toggleFullscreen()}>
            <FullscreenRoundedIcon />
          </button>
        </div>
      </header>

      {snapshot.countInBeat > 0 && (
        <div role="status" className="pointer-events-none fixed bottom-32 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#311d14] px-6 py-3 font-semibold text-amber-50 shadow-lg">
          Entrada · {snapshot.countInBeat} de {snapshot.beatsPerBar}
        </div>
      )}
      <div className={styles.workspace} data-tracks={tracksPanelOpen} data-tools={toolsPanelOpen} data-focus={isFullscreen || (!compactWorkspace && focusMode)}>
        {compactWorkspace && (tracksPanelOpen || toolsPanelOpen) ? <button type="button" aria-label="Cerrar paneles" onClick={() => { setTracksPanelOpen(false); setToolsPanelOpen(false); panelToggleButton.current?.focus(); }} className="fixed inset-0 z-40 bg-[#241a17]/20 backdrop-blur-[6px] lg:hidden" /> : null}
        <aside id="workspace-tracks" aria-label="Pistas e instrumentos" aria-modal={compactWorkspace && tracksPanelOpen ? true : undefined} role={compactWorkspace && tracksPanelOpen ? "dialog" : undefined} data-has-solo={snapshot.tracks.some((track) => track.solo)} className={"order-2 flex min-h-0 min-w-0 flex-col overflow-hidden border border-[#e5d9d1] bg-[#fffdfb] shadow-[0_8px_24px_rgba(66,43,34,0.06)] transition-[width,transform,opacity] duration-300 ease-in-out lg:order-1 lg:rounded-2xl " + (compactWorkspace ? (tracksPanelOpen ? "fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-50 max-h-[min(85dvh,640px)] overflow-auto rounded-2xl shadow-2xl backdrop-blur-md lg:static lg:z-auto lg:max-h-none lg:rounded-2xl lg:shadow-[0_8px_24px_rgba(66,43,34,0.06)]" : "hidden lg:flex") : "")}>
          <div className={"flex min-h-[46px] shrink-0 items-center border-b border-[#e7ddd6] " + (tracksPanelOpen ? (compactWorkspace ? "flex-wrap justify-between gap-2 px-3 py-2" : "justify-between gap-1 px-2 py-1") : "flex-col justify-center gap-1 px-1 py-2")}>
            <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
              {tracksPanelOpen ? <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#30231e]">
                <QueueMusicRoundedIcon sx={{ fontSize: 17 }} />Pistas
                <span className="text-xs font-medium text-[#806e65]">· {snapshot.tracks.length}</span>
              </h2> : null}
              <button type="button" onClick={() => compactWorkspace ? setTracksPanelOpen(false) : toggleDesktopPanel("tracks")} aria-controls="workspace-tracks" aria-expanded={tracksPanelOpen} aria-label={compactWorkspace ? "Cerrar paneles" : tracksPanelOpen ? "Plegar panel de pistas" : "Abrir panel de pistas"} title={compactWorkspace ? "Cerrar paneles" : tracksPanelOpen ? "Plegar pistas" : "Abrir pistas"} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[#8d3f21] hover:bg-[#f4e7de] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8d3f21]">
                {compactWorkspace ? <CloseRoundedIcon fontSize="small" /> : tracksPanelOpen ? <KeyboardArrowLeftRoundedIcon /> : playerMode === "easy" ? <><QueueMusicRoundedIcon /><span className={styles.edgeLabel}>Pistas</span></> : <><KeyboardArrowRightRoundedIcon /><span className="sr-only">Pistas</span></>}
              </button>
            </div>
            {compactWorkspace && tracksPanelOpen ? <WorkspacePanelSwitcher active="tracks" onSelect={selectMobilePanel} /> : null}
            {!tracksPanelOpen && playerMode === "pro" ? <span aria-hidden="true" className="hidden text-[10px] font-semibold tracking-[0.08em] text-[#806e65] [writing-mode:vertical-rl] rotate-180 lg:inline">Pistas</span> : null}
          </div>

          <div aria-hidden={!tracksPanelOpen} className={"flex min-h-0 flex-1 flex-col transition-[opacity,transform,visibility] duration-300 ease-in-out " + (tracksPanelOpen ? "visible translate-x-0 opacity-100" : "invisible pointer-events-none translate-x-1 opacity-0")}>
          <div className="max-h-80 overflow-auto lg:max-h-none lg:min-h-0 lg:flex-1">
            {snapshot.tracks.length ? (
              snapshot.tracks.map((track) => (
                <TrackRow
                  key={track.index}
                  illustrated={playerMode === "easy"}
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

          <div className="border-t border-[#e7ddd6] bg-[#fbf7f4] p-2.5">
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
                onClick={() => actions.setListeningMode(snapshot.listeningMode === "visible" ? "all" : "visible")}
                className="h-9 flex-1 rounded-md border border-[#dfd1c8] bg-white px-2 text-xs font-semibold text-[#654d43] hover:border-[#b97c62]"
              >
                {snapshot.listeningMode === "visible" ? "Oír todo" : "Oír visibles"}
              </button>
            </div>
          </div>
          </div>
        </aside>

        {playerMode === "easy" && (
          <div className={styles.instrumentSurface}>
            <InteractiveStage
              view={stageView}
              key={manifest.edition.id}
              snapshot={snapshot}
              getPreciseClock={getPreciseClock}
              youtubeUrl={guideVideo}
              exitButton={exitButton}
              onSeekTick={actions.seekToTick}
              onInstrument={actions.setInstrument}
              onCapo={actions.setTrackCapo}
              onToggleMute={actions.toggleTrackMute}
              onPlayIfPaused={() => {
                if (!snapshot.isPlaying) actions.playPause();
              }}
              ensembleFallback={
                <BeginnerVisualGuide
                  snapshot={snapshot}
                  youtubeUrl={guideVideo}
                  onInstrument={actions.setInstrument}
                  loading={editionLoading}
                  onSelect={actions.showTracks}
                />
              }
            />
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
                    {`Comprar (${(manifest.work.priceCents / 100).toFixed(2)} USD)`}
                  </button>
                ) : null}
                <Link href="/pricing" className="font-bold text-[#8d3f21] underline">
                  Ver planes Plus / Pro
                </Link>
              </div>
            </div>
          ) : null}
          </div>
        )}

        <section aria-hidden={playerMode === "easy"} inert={playerMode === "easy"} aria-label="Área de partitura" className={stageClass + " " + (playerMode === "easy" ? "pointer-events-none fixed left-0 top-0 -z-10 h-[720px] w-[1000px] opacity-0" : isFullscreen ? "relative h-full w-full" : "")}>
          <div className={styles.scoreHeader}>
            {!isFullscreen && <div className="flex h-11 items-center gap-1">
              {(["score", "tab", "score-tab"] as NotationMode[]).map((mode) => {
                const labels: Record<NotationMode, string> = {
                  score: "Pentagrama",
                  tab: "Tablatura",
                  "score-tab": "Ambos",
                };
                if (mode !== "score" && !hasTablature) return null;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={snapshot.notationMode === mode}
                    onClick={() => actions.setNotationMode(mode)}
                    className={
                      "h-11 border-b-2 px-2 text-xs sm:px-4 sm:text-sm font-semibold transition disabled:opacity-30 " +
                      (snapshot.notationMode === mode
                        ? "border-[#9a4525] text-[#8b371b]"
                        : "border-transparent text-[#6f5b52] hover:text-[#8b371b]")
                    }
                  >
                    {labels[mode]}
                  </button>
                );
              })}
            </div>}
            <div className={styles.scoreActions}>
              <div className={styles.zoom} role="group" aria-label="Zoom de la partitura">
                <button type="button" aria-label="Alejar partitura" disabled={snapshot.zoom <= .55} onClick={() => actions.setZoom(snapshot.zoom - .05)}>
                  <ZoomOutRoundedIcon fontSize="small" />
                </button>
                <button type="button" aria-label="Restablecer zoom" onClick={() => actions.setZoom(initialPlayerSnapshot.zoom)}>
                  {Math.round(snapshot.zoom * 100)} %
                </button>
                <button type="button" aria-label="Acercar partitura" disabled={snapshot.zoom >= 1.3} onClick={() => actions.setZoom(snapshot.zoom + .05)}>
                  <ZoomInRoundedIcon fontSize="small" />
                </button>
              </div>
              <PartPicker tracks={snapshot.tracks} onSelect={actions.showTracks} />
              {playerMode === "pro" && exitButton}
            </div>
          </div>

          <div ref={scrollRef} className="relative min-h-0 flex-1 overflow-auto bg-[#f6efe6] p-1.5 scroll-pb-28 after:block after:h-28 sm:p-3">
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
        </section>

        <aside id="workspace-tools" aria-label="Partes y ajustes" aria-modal={compactWorkspace && toolsPanelOpen ? true : undefined} role={compactWorkspace && toolsPanelOpen ? "dialog" : undefined} className={"order-3 flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-[#e5d9d1] bg-[#fffdfb] shadow-[0_8px_24px_rgba(66,43,34,0.06)] transition-[width,transform,opacity] duration-300 ease-in-out lg:order-3 " + (compactWorkspace ? (toolsPanelOpen ? "fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-50 max-h-[min(85dvh,640px)] shadow-2xl backdrop-blur-md lg:static lg:z-auto lg:max-h-none lg:shadow-[0_8px_24px_rgba(66,43,34,0.06)]" : "hidden lg:flex") : "")}>
          <div className={"flex min-h-[46px] shrink-0 items-center border-b border-[#eee4dd] " + (toolsPanelOpen ? (compactWorkspace ? "flex-wrap justify-between gap-2 px-3 py-2" : "justify-between gap-2 px-3") : "flex-col justify-center gap-1 py-2")}>
            <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
              {toolsPanelOpen ? <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#30231e]"><TuneRoundedIcon sx={{ fontSize: 17 }} />Partes y ajustes</h2> : null}
              <button type="button" onClick={() => compactWorkspace ? setToolsPanelOpen(false) : toggleDesktopPanel("tools")} aria-controls="workspace-tools" aria-expanded={toolsPanelOpen} aria-label={compactWorkspace ? "Cerrar paneles" : toolsPanelOpen ? "Plegar menú de partes y ajustes" : "Abrir menú de partes y ajustes"} title={compactWorkspace ? "Cerrar paneles" : toolsPanelOpen ? "Plegar menú" : "Abrir menú"} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[#8d3f21] hover:bg-[#f4e7de] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8d3f21]">
                {compactWorkspace ? <CloseRoundedIcon fontSize="small" /> : toolsPanelOpen ? <KeyboardArrowRightRoundedIcon /> : playerMode === "easy" ? <><TuneRoundedIcon /><span className={styles.edgeLabel}>Ajustes</span></> : <><KeyboardArrowLeftRoundedIcon /><span className="sr-only">Partes y ajustes</span></>}
              </button>
            </div>
            {compactWorkspace && toolsPanelOpen ? <WorkspacePanelSwitcher active="tools" onSelect={selectMobilePanel} /> : null}
            {!toolsPanelOpen && playerMode === "pro" ? <span aria-hidden="true" className="hidden text-[10px] font-semibold tracking-[0.08em] text-[#806e65] [writing-mode:vertical-rl] lg:inline">Partes y ajustes</span> : null}
          </div>

          <div aria-hidden={!toolsPanelOpen} className={"min-h-0 flex-1 divide-y divide-[#eee4dd] overflow-y-auto transition-[opacity,transform,visibility] duration-300 ease-in-out " + (toolsPanelOpen ? "visible translate-x-0 opacity-100" : "invisible pointer-events-none -translate-x-1 opacity-0")}>
            <section className="p-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-bold text-[#30231e]">Secciones</h3>
                <span className="text-[10px] font-semibold text-[#806e65]">{visibleTracks.length} de {snapshot.tracks.length} partes</span>
              </div>
              {snapshot.sections.length ? (
                <div className="mt-2 space-y-0.5">
                  {snapshot.sections.map((section) => (
                    <button
                      key={section.id}
                      type="button"
                      aria-current={section.id === activeSectionId ? "step" : undefined}
                      onClick={() => {
                        actions.seekToTick(section.tick);
                        if (!snapshot.isPlaying) actions.playPause();
                      }}
                      title={"Reproducir " + section.label}
                      className={"flex min-h-8 w-full items-center justify-between gap-2 rounded-md px-2 text-left text-[11px] transition " + (section.id === activeSectionId ? "bg-[#f4e7de] font-bold text-[#8d3f21]" : "text-[#493a34] hover:bg-[#f8f1ec]")}
                    >
                      <span className="truncate">{section.measure}. {section.label}</span>
                      <PlayArrowRoundedIcon sx={{ fontSize: 16 }} />
                    </button>
                  ))}
                </div>
              ) : <p className="mt-2 text-[11px] leading-4 text-[#806e65]">Esta partitura no contiene secciones marcadas.</p>}
            </section>

            <section className={styles.settings}>
              <ControlSelect label="Edición" value={manifest.edition.id} disabled={editionLoading} onChange={onEditionChange}>
                {manifest.availableEditions.map((edition) => <option key={edition.id} value={edition.id}>{edition.title}</option>)}
              </ControlSelect>
              {playerMode === "pro" && <>
                <ControlSelect label="Lectura" value={snapshot.layoutMode} onChange={mode => void actions.setLayoutMode(mode as "page" | "continuous")}>
                  <option value="continuous">Continua</option>
                  <option value="page">Páginas</option>
                </ControlSelect>
                <label>
                  Tamaño de notas · {Math.round(snapshot.zoom * 100)}%
                  <input aria-label="Tamaño de notas" type="range" min="0.55" max="1.3" step="0.05" value={snapshot.zoom} onChange={event => actions.setZoom(Number(event.target.value))} />
                </label>
              </>}
              <ControlSelect label="Escuchar" value={snapshot.listeningMode} onChange={value => actions.setListeningMode(value as "all" | "visible" | "custom")}>
                <option value="all">Todos los instrumentos</option>
                <option value="visible">Solo partes visibles</option>
                <option value="custom">Mezcla personalizada</option>
              </ControlSelect>
              <div>Transposición
                <div className={styles.transpose}>
                  <button type="button" aria-label="Bajar un semitono" onClick={() => actions.setTranspose(snapshot.transposeSemitones - 1)}><RemoveRoundedIcon fontSize="small" /></button>
                  <span>{snapshot.transposeSemitones > 0 ? "+" : ""}{snapshot.transposeSemitones} {Math.abs(snapshot.transposeSemitones) === 1 ? "semitono" : "semitonos"}</span>
                  <button type="button" aria-label="Subir un semitono" onClick={() => actions.setTranspose(snapshot.transposeSemitones + 1)}><AddRoundedIcon fontSize="small" /></button>
                </div>
              </div>
            </section>

            <details className="p-3">
              <summary className="cursor-pointer text-xs font-bold text-[#30231e]">Opciones adicionales</summary>
              <div className="mt-3 space-y-3 text-xs">
                <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                  <span className="rounded-full border border-[#e1d4cc] bg-white px-2.5 py-1 text-[#4f3d36]">{manifest.capabilities.canPlayFull ? "Edición completa" : "Vista previa"}</span>
                  <span className="rounded-full bg-[#f1e5dd] px-2.5 py-1 text-[#7f472f]">{manifest.viewer.displayName}</span>
                </div>
                <Link href={`/obra/${manifest.work.slug}`} className="inline-flex min-h-8 items-center font-bold text-[#8d3f21] hover:underline">Ficha editorial →</Link>
                <ControlSelect
                  label="Calidad de sonido"
                  value={snapshot.soundFontProfile}
                  onChange={value => actions.setSoundFontProfile(value as "studio" | "light")}
                >
                  <option value="studio">Estudio · FluidR3Mono GM (14.5 MB)</option>
                  <option value="light">Ligero · Sonivox GM (1 MB)</option>
                </ControlSelect>
                <div className="space-y-2 border-t border-[#e7ddd6] pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-[#30231e]">Audio local de referencia</h4>
                    {localAudio ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (localAudio.synthBackup !== null) actions.setMasterVolume(localAudio.synthBackup);
                          setLocalAudio(null);
                        }}
                        className="font-semibold text-[#8d3f21] hover:underline"
                      >
                        Quitar
                      </button>
                    ) : null}
                  </div>
                  <p className="text-[11px] leading-4 text-[#806e65]">
                    Carga un .wav o .mp3 desde tu PC para escucharlo sincronizado. No se sube a ningún servidor.
                  </p>
                  <label className="inline-flex min-h-8 cursor-pointer items-center justify-center rounded-md border border-[#dfd1c8] bg-white px-2.5 font-semibold text-[#4f3d36] hover:border-[#8d3f21]">
                    <span>{localAudio ? "Cambiar audio" : "Elegir .wav / .mp3"}</span>
                    <input
                      type="file"
                      accept="audio/*,.wav,.mp3,.ogg,.m4a"
                      className="sr-only"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (!file) return;
                        setLocalAudio((prev) => ({
                          url: URL.createObjectURL(file),
                          name: file.name,
                          volume: prev?.volume ?? 0.9,
                          synthBackup: prev?.synthBackup ?? null,
                        }));
                      }}
                    />
                  </label>
                  {localAudio ? (
                    <div className="space-y-2 rounded-md border border-[#ead8ca] bg-[#fffaf5] p-2">
                      <audio ref={localAudioRef} src={localAudio.url} preload="auto" className="hidden" />
                      <p className="truncate font-semibold text-[#3d2d27]" title={localAudio.name}>{localAudio.name}</p>
                      <label className="block text-[11px] text-[#6f5b52]">
                        Volumen audio local · {Math.round(localAudio.volume * 100)}%
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.05"
                          value={localAudio.volume}
                          onChange={(e) => setLocalAudio({ ...localAudio, volume: Number(e.target.value) })}
                          className="mt-1 block w-full accent-[#8d3f21]"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (localAudio.synthBackup === null) {
                            const prevMaster = snapshot.masterVolume;
                            actions.setMasterVolume(0);
                            setLocalAudio({ ...localAudio, synthBackup: prevMaster });
                          } else {
                            actions.setMasterVolume(localAudio.synthBackup);
                            setLocalAudio({ ...localAudio, synthBackup: null });
                          }
                        }}
                        className="min-h-8 w-full rounded-md border border-[#dfd1c8] bg-white px-2 font-semibold text-[#7d371c] hover:border-[#8d3f21]"
                      >
                        {localAudio.synthBackup === null ? "Solo audio local (silenciar MIDI)" : "Restaurar sonido MIDI"}
                      </button>
                    </div>
                  ) : null}
                </div>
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
        </aside>
        <PlaybackBar snapshot={snapshot} actions={actions} manifest={manifest} />
      </div>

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
