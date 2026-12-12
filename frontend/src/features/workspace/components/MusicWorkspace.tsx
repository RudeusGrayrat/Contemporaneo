"use client";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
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
import StopRoundedIcon from "@mui/icons-material/StopRounded";
import TimerOutlinedIcon from "@mui/icons-material/TimerOutlined";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import VolumeOffRoundedIcon from "@mui/icons-material/VolumeOffRounded";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import ZoomInRoundedIcon from "@mui/icons-material/ZoomInRounded";
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { NotationMode, PlayerTrack } from "../player/AlphaTabPlayerController";
import { useAlphaTabPlayer } from "../player/useAlphaTabPlayer";
import type { PlaybackManifest } from "../types";
import StudyPanel from "./StudyPanel";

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
        (compact ? "h-8 w-8 " : "h-10 w-10 ") +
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
  onVisible,
  onOnly,
  onMute,
  onSolo,
  onVolume,
}: {
  track: PlayerTrack;
  onVisible: () => void;
  onOnly: () => void;
  onMute: () => void;
  onSolo: () => void;
  onVolume: (value: number) => void;
}) {
  return (
    <article className={"border-b border-[#eadfd8] px-4 py-4 " + (track.visible ? "bg-[#fffaf6]" : "bg-white")}>
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-[#f1e3da] text-[#984321]">
          <LibraryMusicRoundedIcon fontSize="small" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <strong className="block truncate text-sm text-[#281d19]">{track.name}</strong>
              <span className="mt-0.5 block text-xs text-[#7a6860]">
                {track.instrument}{track.supportsTablature ? " · tablatura" : ""}
              </span>
            </div>
            <ToolButton
              compact
              active={track.visible}
              label={track.visible ? "Ocultar parte" : "Mostrar parte"}
              onClick={onVisible}
            >
              {track.visible ? <VisibilityRoundedIcon fontSize="small" /> : <VisibilityOffRoundedIcon fontSize="small" />}
            </ToolButton>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <VolumeUpRoundedIcon className="text-[#8d705f]" sx={{ fontSize: 17 }} />
            <input
              aria-label={"Volumen de " + track.name}
              type="range"
              min="0"
              max="1.5"
              step="0.05"
              value={track.volume}
              onChange={(event) => onVolume(Number(event.target.value))}
              className="min-w-0 flex-1 accent-[#9a4525]"
            />
            <button
              type="button"
              onClick={onOnly}
              className="grid h-7 w-7 place-items-center rounded-md text-[#6b554b] transition hover:bg-[#f2e6de] hover:text-[#8d3f21]"
              title="Mostrar solo esta parte"
              aria-label="Mostrar solo esta parte"
            >
              <HeadphonesRoundedIcon sx={{ fontSize: 17 }} />
            </button>
            <button
              type="button"
              onClick={onSolo}
              className={
                "h-7 min-w-7 rounded-md border px-2 text-[11px] font-bold transition " +
                (track.solo
                  ? "border-[#9a4525] bg-[#9a4525] text-white"
                  : "border-[#dfd0c7] bg-white text-[#654c41]")
              }
            >
              S
            </button>
            <button
              type="button"
              onClick={onMute}
              className={
                "h-7 min-w-7 rounded-md border px-2 text-[11px] font-bold transition " +
                (track.muted
                  ? "border-[#33241e] bg-[#33241e] text-white"
                  : "border-[#dfd0c7] bg-white text-[#654c41]")
              }
            >
              M
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function NotationSelector({
  value,
  hasTablature,
  onChange,
}: {
  value: NotationMode;
  hasTablature: boolean;
  onChange: (value: NotationMode) => void;
}) {
  const options: Array<{ value: NotationMode; label: string }> = [
    { value: "score", label: "Partitura" },
    { value: "tab", label: "Tablatura" },
    { value: "score-tab", label: "Ambos" },
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map((option) => {
        const disabled = option.value === "tab" && !hasTablature;
        return (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={
              "min-h-14 rounded-md border px-2 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-35 " +
              (value === option.value
                ? "border-[#a34b2b] bg-[#fff7f1] text-[#8c371b]"
                : "border-[#e4d8d0] bg-white text-[#5c4840] hover:border-[#c89179]")
            }
          >
            <LibraryMusicRoundedIcon sx={{ display: "block", margin: "0 auto 3px", fontSize: 19 }} />
            {option.label}
          </button>
        );
      })}
    </div>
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
  const visibleTracks = useMemo(() => snapshot.tracks.filter((track) => track.visible), [snapshot.tracks]);
  const hasTablature = snapshot.tracks.some((track) => track.supportsTablature);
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
    <div className="mx-auto flex min-h-[calc(100vh-76px)] max-w-[1760px] flex-col px-3 pb-3 pt-[84px] sm:px-4">
      {manifest.viewer.status === "authenticated" ? <StudyPanel key={manifest.edition.id} slug={manifest.work.slug} editionId={manifest.edition.id} positionMs={snapshot.positionMs} tickPosition={snapshot.currentTick} playbackSpeed={snapshot.playbackSpeed} ready={snapshot.isPlayerReady} onResume={(position, speed) => { actions.setPlaybackSpeed(speed); actions.seek(position); }} /> : null}
      <header className="flex flex-col gap-4 border-x border-t border-[#e5dad3] bg-[#fffdfb] px-4 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/biblioteca"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-[#6d5146] transition hover:bg-[#f3e8e0] hover:text-[#8d3f21]"
            title="Volver a la biblioteca"
          >
            <ArrowBackRoundedIcon fontSize="small" />
          </Link>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-[#efe0d6] text-[#96401f]">
            <MusicNoteRoundedIcon />
          </span>
          <div className="min-w-0">
            <h1 className="truncate font-serif text-xl font-bold text-[#241a17] sm:text-2xl">{manifest.work.title}</h1>
            <p className="truncate text-sm text-[#725f57]">
              {manifest.work.composer} · {manifest.edition.title} · v{manifest.scoreVersion.version}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex h-9 items-center gap-2 rounded-full border border-[#e1d4cc] bg-white px-3 font-semibold text-[#4f3d36]">
            {manifest.capabilities.canPlayFull ? (
              <CheckCircleOutlineRoundedIcon className="text-[#417548]" fontSize="small" />
            ) : (
              <LockOutlinedIcon className="text-[#9a5032]" fontSize="small" />
            )}
            {manifest.capabilities.canPlayFull ? "Edicion completa" : "Preview seguro"}
          </span>
          <span className="rounded-full bg-[#f1e5dd] px-3 py-2 font-semibold text-[#7f472f]">
            {manifest.viewer.displayName}
          </span>
        </div>
      </header>

      <section className="border-x border-t border-[#e5dad3] bg-[#fbf7f4] px-4 py-3" aria-label="Configuracion de la partitura">
        <div className="flex flex-wrap items-end gap-3">
          <ControlSelect
            label="Edicion"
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

          <ControlSelect
            label="Modo de notacion"
            value={snapshot.notationMode}
            onChange={(value) => actions.setNotationMode(value as NotationMode)}
          >
            <option value="score">Solo partitura</option>
            <option value="tab" disabled={!hasTablature}>Solo tablatura</option>
            <option value="score-tab">Partitura + tablatura</option>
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
          </div>
        </div>
      </section>

      <div className="grid flex-1 overflow-hidden border border-[#e0d3cb] bg-white xl:min-h-[650px] xl:grid-cols-[276px_minmax(0,1fr)_300px]">
        <aside className="order-2 border-t border-[#e7ddd6] bg-white xl:order-1 xl:border-r xl:border-t-0">
          <div className="flex items-center justify-between border-b border-[#e7ddd6] px-4 py-4">
            <div>
              <h2 className="text-sm font-bold text-[#30231e]">Pistas / Instrumentos</h2>
              <p className="mt-0.5 text-xs text-[#806e65]">{snapshot.tracks.length} partes detectadas</p>
            </div>
            <TuneRoundedIcon className="text-[#9b4b2e]" fontSize="small" />
          </div>

          <div className="max-h-[520px] overflow-auto xl:max-h-[calc(100vh-355px)]">
            {snapshot.tracks.length ? (
              snapshot.tracks.map((track) => (
                <TrackRow
                  key={track.index}
                  track={track}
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
                className="h-8 flex-1 rounded-md border border-[#dfd1c8] bg-white px-2 text-xs font-semibold text-[#654d43] hover:border-[#b97c62]"
              >
                Mostrar todas
              </button>
              <button
                type="button"
                onClick={() => actions.setListeningMode("visible")}
                className="h-8 flex-1 rounded-md border border-[#dfd1c8] bg-white px-2 text-xs font-semibold text-[#654d43] hover:border-[#b97c62]"
              >
                Oir visibles
              </button>
            </div>
            <label className="mt-4 block text-xs font-semibold text-[#6e584f]">
              Volumen maestro
              <span className="float-right tabular-nums">{Math.round(snapshot.masterVolume * 100)}%</span>
              <span className="mt-2 flex items-center gap-2">
                <VolumeUpRoundedIcon sx={{ fontSize: 18 }} />
                <input
                  aria-label="Volumen maestro"
                  type="range"
                  min="0"
                  max="1.5"
                  step="0.05"
                  value={snapshot.masterVolume}
                  onChange={(event) => actions.setMasterVolume(Number(event.target.value))}
                  className="w-full accent-[#9a4525]"
                />
              </span>
            </label>
          </div>
        </aside>

        <section className="order-1 min-w-0 bg-[#f4efea] xl:order-2">
          <div className="flex min-h-12 items-center justify-between border-b border-[#e4d9d1] bg-[#fffdfb] px-4">
            <div className="flex h-12 items-center gap-1">
              {(["score", "tab", "score-tab"] as NotationMode[]).map((mode) => {
                const labels: Record<NotationMode, string> = {
                  score: "Partitura",
                  tab: "Tablatura",
                  "score-tab": "Ambos",
                };
                const disabled = mode === "tab" && !hasTablature;
                return (
                  <button
                    key={mode}
                    type="button"
                    disabled={disabled}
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
            <div className="hidden items-center gap-2 text-xs text-[#79675e] sm:flex">
              <ZoomInRoundedIcon sx={{ fontSize: 17 }} />
              {visibleTracks.length} de {snapshot.tracks.length} partes
            </div>
          </div>

          <div ref={scrollRef} className="relative max-h-[calc(100vh-300px)] min-h-[650px] overflow-auto bg-[#f4efea] p-3 sm:p-5">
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
            <div className="mx-auto min-h-[700px] max-w-[1120px] overflow-hidden rounded-md border border-[#e1d7cf] bg-[#fffdf9] shadow-[0_10px_30px_rgba(83,54,42,0.07)]">
              <div ref={containerRef} className="alphatab-score min-h-[620px] w-full" />
            </div>
          </div>
        </section>

        <aside className="order-3 border-t border-[#e7ddd6] bg-[#fbf8f5] xl:border-l xl:border-t-0">
          <section className="border-b border-[#e7ddd6] p-4">
            <h2 className="text-sm font-bold text-[#30231e]">Vista personalizada</h2>
            <p className="mt-1 text-xs leading-5 text-[#806e65]">Elige que partes aparecen en el lienzo.</p>
            <div className="mt-4 space-y-1">
              {snapshot.tracks.map((track) => (
                <label key={track.index} className="flex min-h-9 items-center justify-between gap-3 rounded-md px-2 text-xs hover:bg-white">
                  <span className="flex min-w-0 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={track.visible}
                      onChange={(event) => actions.setTrackVisible(track.index, event.target.checked)}
                      className="accent-[#984321]"
                    />
                    <span className="truncate font-semibold text-[#4e3b34]">{track.name}</span>
                  </span>
                  <span className="shrink-0 text-[10px] font-bold uppercase text-[#8a756b]">
                    {track.muted ? "Mute" : track.solo ? "Solo" : "Activo"}
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section className="border-b border-[#e7ddd6] p-4">
            <h2 className="text-sm font-bold text-[#30231e]">Modo de notacion</h2>
            <div className="mt-3">
              <NotationSelector
                value={snapshot.notationMode}
                hasTablature={hasTablature}
                onChange={actions.setNotationMode}
              />
            </div>
          </section>

          <section className="border-b border-[#e7ddd6] p-4">
            <h2 className="text-sm font-bold text-[#30231e]">Herramientas</h2>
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
              <ToolButton label="Loop" active={snapshot.looping} onClick={actions.toggleLooping}>
                <LoopRoundedIcon />
              </ToolButton>
              <ToolButton label="Metronomo" active={snapshot.metronomeEnabled} onClick={actions.toggleMetronome}>
                <GraphicEqRoundedIcon />
              </ToolButton>
              <ToolButton label="Cuenta de entrada" active={snapshot.countInEnabled} onClick={actions.toggleCountIn}>
                <TimerOutlinedIcon />
              </ToolButton>
            </div>
            <p className="mt-3 text-center text-[11px] text-[#806e65]">Transportar {snapshot.transposeSemitones} semitonos</p>
          </section>

          <section className="p-4">
            <h2 className="text-sm font-bold text-[#30231e]">Informacion</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-[#806e65]">Formato</dt>
                <dd className="font-bold uppercase text-[#3d2d27]">{manifest.scoreVersion.sourceFormat}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#806e65]">Edicion</dt>
                <dd className="text-right font-bold text-[#3d2d27]">{manifest.edition.instrument}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#806e65]">Motor</dt>
                <dd className="text-right font-bold text-[#3d2d27]">{snapshot.soundFontLabel} ({Math.round(snapshot.soundFontProgress * 100)}%)</dd>
              </div>
            </dl>

            {manifest.limitation ? (
              <div className="mt-4 rounded-md border border-[#d7b5a2] bg-[#fff8f2] p-3">
                <p className="text-xs leading-5 text-[#6d4635]">{manifest.limitation.reason}</p>
                <Link href="/pricing" className="mt-2 inline-flex text-xs font-bold text-[#8d3f21] hover:underline">
                  Ver membresias
                </Link>
              </div>
            ) : null}
          </section>
        </aside>
      </div>

      <section className="sticky bottom-0 z-30 grid min-h-[86px] gap-3 border border-t-0 border-[#dfd2ca] bg-[#fffdfb] px-4 py-3 shadow-[0_-8px_24px_rgba(66,43,34,0.08)] lg:grid-cols-[250px_minmax(360px,1fr)_260px] lg:items-center">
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
            <ToolButton label="Volver al inicio" onClick={actions.restart} disabled={!snapshot.isPlayerReady}>
              <ReplayRoundedIcon />
            </ToolButton>
            <button
              type="button"
              aria-label={snapshot.isPlaying ? "Pausar" : "Reproducir"}
              disabled={!snapshot.isPlayerReady}
              onClick={actions.playPause}
              className="grid h-12 w-12 place-items-center rounded-full bg-[#a44724] text-white shadow-sm transition hover:bg-[#843519] disabled:opacity-40"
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
              aria-label="Posicion de reproduccion"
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

        <div className="flex items-center justify-end gap-3">
          <SpeedRoundedIcon className="text-[#765e53]" fontSize="small" />
          <select
            aria-label="Velocidad"
            value={snapshot.playbackSpeed}
            onChange={(event) => actions.setPlaybackSpeed(Number(event.target.value))}
            className="h-9 rounded-md border border-[#e1d4cc] bg-white px-2 text-xs font-bold text-[#523d34]"
          >
            <option value={0.5}>50%</option>
            <option value={0.75}>75%</option>
            <option value={1}>100%</option>
            <option value={1.25}>125%</option>
            <option value={1.5}>150%</option>
          </select>
          {snapshot.masterVolume === 0 ? <VolumeOffRoundedIcon fontSize="small" /> : <VolumeUpRoundedIcon fontSize="small" />}
          <input
            aria-label="Volumen maestro"
            type="range"
            min="0"
            max="1.5"
            step="0.05"
            value={snapshot.masterVolume}
            onChange={(event) => actions.setMasterVolume(Number(event.target.value))}
            className="w-24 accent-[#9a4525]"
          />
        </div>
      </section>
    </div>
  );
}

export default function MusicWorkspace({ slug }: { slug: string }) {
  const [manifest, setManifest] = useState<PlaybackManifest | null>(null);
  const [editionId, setEditionId] = useState<string | null>(null);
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
