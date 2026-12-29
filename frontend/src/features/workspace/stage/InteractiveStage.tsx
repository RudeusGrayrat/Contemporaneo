"use client";

import VolumeOffRoundedIcon from "@mui/icons-material/VolumeOffRounded";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import { useMemo, useState, type ReactNode } from "react";
import InstrumentIcon from "../components/InstrumentIcon";
import { family, type Kind } from "../components/instrumentFamily";
import { partName } from "../components/PartPicker";
import type {
  PlayerSnapshot,
  PlayerTrack,
  ScoreSection,
} from "../player/AlphaTabPlayerController";
import InstrumentHeroStage from "./InstrumentHeroStage";
import MiniStaffStrip from "./MiniStaffStrip";
import NoteHighwayCard, { type GuideLevel } from "./NoteHighwayCard";
import {
  queryTrackOrbitStatus,
  type PreciseClockState,
  type TrackTimeline,
} from "./scoreTimeline";
import { ASSET_URLS, isStringKind, isWindKind, pitchName } from "./stageAssets";
import styles from "./stage.module.css";

export type StageMode = "focus" | "duo" | "ensemble";
export type StringViewMode = "studio" | "perspective";

function orbitThumbnailForKind(kind: Kind): { src: string; className: string } | null {
  switch (kind) {
    case "violin":
    case "viola":
    case "cello":
      return { src: ASSET_URLS.violin, className: styles.orbitThumbTilt };
    case "guitar":
    case "bass":
      return { src: ASSET_URLS.guitar, className: styles.orbitThumbTilt };
    case "flute":
      return { src: ASSET_URLS.flute, className: styles.orbitThumbWind };
    case "clarinet":
      return { src: ASSET_URLS.clarinet, className: styles.orbitThumbWind };
    case "piano":
      return { src: ASSET_URLS.piano, className: styles.orbitThumbPiano };
    default:
      return null;
  }
}

function pickDefaultPrimary(tracks: PlayerTrack[]): number {
  if (!tracks.length) return 0;
  const violin = tracks.find((t) => family(t) === "violin");
  if (violin) return violin.index;
  const guitar = tracks.find((t) => family(t) === "guitar");
  if (guitar) return guitar.index;
  return tracks[0].index;
}

function pickDefaultSecondary(tracks: PlayerTrack[], primaryIndex: number): number {
  const piano = tracks.find((t) => t.index !== primaryIndex && family(t) === "piano");
  if (piano) return piano.index;
  const other = tracks.find((t) => t.index !== primaryIndex);
  return other ? other.index : primaryIndex;
}

function buildEffectiveSections(
  explicitSections: ScoreSection[],
  timeline: TrackTimeline | undefined,
): ScoreSection[] {
  if (explicitSections.length > 0) return explicitSections;
  const measures = timeline?.measures ?? [];
  if (measures.length < 6) return [];

  const labels = ["A · Amanecer", "B · Impulso", "C · Resonancia", "D · Coda"];
  const count = measures.length >= 12 ? 4 : 3;
  const step = Math.max(2, Math.floor(measures.length / count));
  const generated: ScoreSection[] = [];
  for (let i = 0; i < count; i += 1) {
    const m = measures[Math.min(measures.length - 1, i * step)];
    if (m && !generated.some((g) => g.measure === m.measure)) {
      generated.push({
        id: `auto-${m.measure}`,
        label: labels[i],
        measure: m.measure,
        tick: m.startTick,
      });
    }
  }
  return generated;
}

function getTrackStatusInfo(
  track: PlayerTrack,
  timeline: TrackTimeline | undefined,
  snapshot: PlayerSnapshot,
) {
  const kind = family(track);
  const wind = isWindKind(kind);
  const active = snapshot.activeNotes.filter((n) => n.trackIndex === track.index);
  const orbit = queryTrackOrbitStatus(timeline, snapshot.positionMs);
  const sounding = active.length > 0;
  const noteText = sounding
    ? Array.from(new Set(active.map((n) => pitchName(wind ? n.writtenMidi : n.midi))))
        .slice(0, 2)
        .join("+")
    : orbit.nextNote
      ? `c.${orbit.nextNote.measure}`
      : "—";

  const firstActive = active[0];
  const transpositionBadge =
    firstActive && firstActive.writtenMidi !== firstActive.midi
      ? {
          written: pitchName(firstActive.writtenMidi),
          concert: pitchName(firstActive.midi),
        }
      : null;

  return { kind, sounding, noteText, transpositionBadge, muted: track.muted || track.volume === 0 };
}

export default function InteractiveStage({
  snapshot,
  getPreciseClock,
  youtubeUrl,
  exitButton,
  ensembleFallback,
  onSeekTick,
  onToggleMute,
  onPlayIfPaused,
}: {
  snapshot: PlayerSnapshot;
  getPreciseClock: () => PreciseClockState;
  youtubeUrl?: string | null;
  exitButton?: ReactNode;
  ensembleFallback: ReactNode;
  onSeekTick: (tick: number) => void;
  onToggleMute: (trackIndex: number) => void;
  onPlayIfPaused: () => void;
}) {
  const { tracks, timelines, currentMeasure, currentTick, transposeSemitones } = snapshot;
  const [requestedMode, setStageMode] = useState<StageMode>("focus");
  const [stringView, setStringView] = useState<StringViewMode>("studio");
  const [guideLevel, setGuideLevel] = useState<GuideLevel>("beginner");
  const [selectedPrimary, setPrimaryIndex] = useState<number | null>(null);
  const [selectedSecondary, setSecondaryIndex] = useState<number | null>(null);
  const [showVideo, setShowVideo] = useState(false);

  const stageMode: StageMode = tracks.length < 2 ? "focus" : requestedMode;
  const resolvedPrimaryIndex =
    selectedPrimary !== null && tracks.some((t) => t.index === selectedPrimary)
      ? selectedPrimary
      : pickDefaultPrimary(tracks);
  const resolvedSecondaryIndex =
    selectedSecondary !== null &&
    selectedSecondary !== resolvedPrimaryIndex &&
    tracks.some((t) => t.index === selectedSecondary)
      ? selectedSecondary
      : pickDefaultSecondary(tracks, resolvedPrimaryIndex);

  const displayNames = useMemo(
    () => tracks.map((track) => partName(track, tracks)),
    [tracks],
  );

  const primaryTrack = tracks.find((t) => t.index === resolvedPrimaryIndex) ?? tracks[0];
  const secondaryTrack =
    tracks.find((t) => t.index === resolvedSecondaryIndex && t.index !== primaryTrack?.index) ??
    tracks.find((t) => t.index !== primaryTrack?.index) ??
    primaryTrack;

  const primaryKind = primaryTrack ? family(primaryTrack) : "notes";
  const primaryIsString = isStringKind(primaryKind);
  const primaryIsWind = isWindKind(primaryKind);
  const primaryIsPiano = primaryKind === "piano";
  const usePerspectiveLayout =
    stageMode === "focus" && primaryIsString && stringView === "perspective";

  const sections = useMemo(
    () => buildEffectiveSections(snapshot.sections, timelines[primaryTrack?.index ?? 0]),
    [primaryTrack?.index, snapshot.sections, timelines],
  );

  const activeSectionId = useMemo(
    () => [...sections].reverse().find((s) => s.measure <= currentMeasure)?.id,
    [currentMeasure, sections],
  );

  const primaryStatus = useMemo(
    () =>
      primaryTrack
        ? getTrackStatusInfo(primaryTrack, timelines[primaryTrack.index], snapshot)
        : null,
    [primaryTrack, snapshot, timelines],
  );

  const secondaryStatus = useMemo(
    () =>
      secondaryTrack
        ? getTrackStatusInfo(secondaryTrack, timelines[secondaryTrack.index], snapshot)
        : null,
    [secondaryTrack, snapshot, timelines],
  );

  const companionTracks = useMemo(() => {
    if (tracks.length <= 1) return [];
    const excluded =
      stageMode === "duo"
        ? new Set([primaryTrack?.index, secondaryTrack?.index])
        : new Set([primaryTrack?.index]);
    return tracks
      .filter((t) => !excluded.has(t.index))
      .map((t) => {
        const info = getTrackStatusInfo(t, timelines[t.index], snapshot);
        return {
          track: t,
          name: displayNames[t.index],
          thumb: orbitThumbnailForKind(info.kind),
          ...info,
        };
      });
  }, [displayNames, primaryTrack?.index, secondaryTrack?.index, snapshot, stageMode, timelines, tracks]);

  if (stageMode === "ensemble") {
    return (
      <section className={styles.stageRoot} aria-label="Escenario de instrumentos en conjunto">
        <div className={styles.topBar}>
          {tracks.length > 1 ? (
            <div className={styles.modeSwitch} role="group" aria-label="Modalidad de ensayo">
              <button type="button" className={styles.modeBtn} onClick={() => setStageMode("focus")}>
                1 foco
              </button>
              <button type="button" className={styles.modeBtn} onClick={() => setStageMode("duo")}>
                Dúo
              </button>
              <button
                type="button"
                aria-pressed="true"
                className={`${styles.modeBtn} ${styles.modeBtnActive}`}
                onClick={() => setStageMode("ensemble")}
              >
                <span className={styles.modeDot} />
                {tracks.length}
              </button>
            </div>
          ) : null}
          <div className={styles.rightMeta}>{exitButton}</div>
        </div>
        {ensembleFallback}
      </section>
    );
  }

  return (
    <section className={styles.stageRoot} aria-label="Escenario interactivo de instrumentos">
      {/* Ondas acusticas concentricas editoriales sobre el papel marfil */}
      {!usePerspectiveLayout && stageMode === "focus" ? (
        <svg
          className={styles.acousticRings}
          viewBox="0 0 1200 700"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <circle cx="585" cy="400" r="175" fill="none" stroke="#e2d1c1" strokeWidth="1.05" />
          <circle cx="585" cy="400" r="295" fill="none" stroke="#e5d6c7" strokeWidth="1.05" />
          <circle cx="585" cy="400" r="425" fill="none" stroke="#e9ddd0" strokeWidth="0.95" />
          <circle cx="585" cy="400" r="560" fill="none" stroke="#eee4d9" strokeWidth="0.95" />
        </svg>
      ) : null}

      {/* Barra superior limpia: Modalidad | Secciones | Guia Principiante/Pro */}
      <div className={styles.topBar}>
        <div className="flex flex-wrap items-center gap-2">
          {tracks.length > 1 ? (
            <div className={styles.modeSwitch} role="group" aria-label="Modalidad de ensayo">
              <button
                type="button"
                aria-pressed={stageMode === "focus"}
                className={`${styles.modeBtn} ${stageMode === "focus" ? styles.modeBtnActive : ""}`}
                onClick={() => setStageMode("focus")}
              >
                {stageMode === "focus" ? <span className={styles.modeDot} /> : null}
                1 foco
              </button>
              <button
                type="button"
                aria-pressed={stageMode === "duo"}
                className={`${styles.modeBtn} ${stageMode === "duo" ? styles.modeBtnActive : ""}`}
                onClick={() => {
                  if (resolvedSecondaryIndex === resolvedPrimaryIndex) {
                    setSecondaryIndex(pickDefaultSecondary(tracks, resolvedPrimaryIndex));
                  }
                  setStageMode("duo");
                }}
              >
                {stageMode === "duo" ? <span className={styles.modeDot} /> : null}
                Dúo
              </button>
              <button
                type="button"
                aria-pressed={false}
                title="Ver cuadrícula con todos los instrumentos"
                className={styles.modeBtn}
                onClick={() => setStageMode("ensemble")}
              >
                {tracks.length}
              </button>
            </div>
          ) : null}

          {stageMode === "focus" && primaryIsString ? (
            <div className={styles.viewSwitch} role="group" aria-label="Ángulo de cámara">
              <button
                type="button"
                aria-pressed={stringView === "studio"}
                className={`${styles.viewBtn} ${stringView === "studio" ? styles.viewBtnActive : ""}`}
                onClick={() => setStringView("studio")}
              >
                Estudio
              </button>
              <button
                type="button"
                aria-pressed={stringView === "perspective"}
                className={`${styles.viewBtn} ${
                  stringView === "perspective" ? styles.viewBtnActive : ""
                }`}
                onClick={() => setStringView("perspective")}
              >
                Perspectiva
              </button>
            </div>
          ) : null}

          <span className="hidden rounded-full border border-[#e4d6c8] bg-white/80 px-2.5 py-1 text-xs font-bold tabular-nums text-[#5d473c] sm:inline-flex">
            c.{currentMeasure} · {snapshot.beat}/{snapshot.beatsPerBar}
          </span>
        </div>

        {sections.length > 0 ? (
          <div className={styles.sectionsRow} role="navigation" aria-label="Secciones de la obra">
            {sections.map((sec) => {
              const active = sec.id === activeSectionId;
              return (
                <button
                  key={sec.id}
                  type="button"
                  aria-current={active ? "step" : undefined}
                  onClick={() => {
                    onSeekTick(sec.tick);
                    onPlayIfPaused();
                  }}
                  className={`${styles.sectionPill} ${active ? styles.sectionPillActive : ""}`}
                >
                  {sec.label}
                </button>
              );
            })}
          </div>
        ) : null}

        <div className={styles.rightMeta}>
          {primaryStatus?.transpositionBadge ? (
            <span className={styles.transposePill}>
              Escrita <strong>{primaryStatus.transpositionBadge.written}</strong> · Suena{" "}
              <strong>{primaryStatus.transpositionBadge.concert}</strong>
            </span>
          ) : (
            <span
              className={styles.legendPill}
              title="Las marcas rellenas indican la nota actual y los contornos la siguiente posición"
            >
              <i className={styles.dotActual} /> Actual · <i className={styles.dotNext} /> Siguiente
            </span>
          )}

          <div className={styles.guideSwitch} role="group" aria-label="Nivel de guía">
            <span className="px-1.5 text-[11px] font-semibold text-[#7d685c]">Guía:</span>
            <button
              type="button"
              aria-pressed={guideLevel === "beginner"}
              className={`${styles.guideBtn} ${
                guideLevel === "beginner" ? styles.guideBtnActive : ""
              }`}
              onClick={() => setGuideLevel("beginner")}
            >
              Principiante
            </button>
            <button
              type="button"
              aria-pressed={guideLevel === "pro"}
              className={`${styles.guideBtn} ${guideLevel === "pro" ? styles.guideBtnActive : ""}`}
              onClick={() => setGuideLevel("pro")}
            >
              Pro
            </button>
          </div>

          {youtubeUrl ? (
            <button
              type="button"
              aria-pressed={showVideo}
              onClick={() => setShowVideo((v) => !v)}
              className={styles.utilityBtn}
            >
              Video
            </button>
          ) : null}
          {exitButton}
        </div>
      </div>

      {/* Tira superior compacta de acompanantes (siempre visible en Duo y Piano 1 foco; movil en el resto) */}
      {companionTracks.length > 0 ? (
        <div
          className={`${styles.companionStrip} ${
            stageMode === "focus" && !primaryIsPiano && !usePerspectiveLayout
              ? styles.mobileOnlyStrip
              : usePerspectiveLayout
                ? styles.hiddenDesktopStrip
                : ""
          }`}
          aria-label="Instrumentos acompañantes"
        >
          {companionTracks.map((item) => (
            <div
              key={item.track.index}
              className={styles.companionChip}
              data-sounding={item.sounding}
              data-muted={item.muted}
            >
              <button
                type="button"
                className={styles.chipSelectBtn}
                title={`Enfocar ${item.name}`}
                onClick={() => setPrimaryIndex(item.track.index)}
              >
                <InstrumentIcon kind={item.kind} />
                <strong>{item.name}</strong>
                <span>·</span>
                <span className={item.sounding ? styles.chipNote : styles.chipRest}>
                  {item.noteText}
                </span>
              </button>
              <button
                type="button"
                className={styles.chipMuteBtn}
                aria-pressed={item.muted}
                aria-label={item.muted ? `Activar sonido de ${item.name}` : `Silenciar ${item.name}`}
                onClick={() => onToggleMute(item.track.index)}
              >
                {item.muted ? (
                  <VolumeOffRoundedIcon sx={{ fontSize: 14 }} />
                ) : (
                  <VolumeUpRoundedIcon sx={{ fontSize: 14 }} />
                )}
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {showVideo && youtubeUrl ? (
        <div className="relative z-10 mx-auto w-full max-w-md px-4 pb-1">
          <iframe
            className="aspect-video w-full rounded-xl border border-[#dfd0c3] shadow"
            src={youtubeUrl}
            title="Video guía"
            allowFullScreen
          />
        </div>
      ) : null}

      {/* ARENA PRINCIPAL: 4 layouts editoriales fieles a las 4 referencias */}
      <div className={styles.arena}>
        {!primaryTrack ? (
          <div className="grid flex-1 place-items-center text-sm font-semibold text-[#756258]">
            Preparando escenario musical…
          </div>
        ) : stageMode === "duo" && secondaryTrack && tracks.length > 1 ? (
          /* LAYOUT D: DUO abierto con filete central fino (fiel a media_1798499653873_c03eee73.jpg) */
          <>
            <div className={styles.duoOpenGrid}>
              <div className={styles.duoHalf}>
                <header className={styles.duoHeader}>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Cambiar primer instrumento"
                      value={primaryTrack.index}
                      onChange={(e) => {
                        const nextIdx = Number(e.target.value);
                        if (nextIdx === secondaryTrack.index) {
                          setSecondaryIndex(primaryTrack.index);
                        }
                        setPrimaryIndex(nextIdx);
                      }}
                      className={styles.duoTrackSelect}
                    >
                      {tracks.map((candidate) => (
                        <option key={candidate.index} value={candidate.index}>
                          {displayNames[candidate.index]}
                        </option>
                      ))}
                    </select>
                    <span className={styles.duoNoteText}>· {primaryStatus?.noteText}</span>
                  </div>
                  <button
                    type="button"
                    aria-pressed={primaryStatus?.muted}
                    onClick={() => onToggleMute(primaryTrack.index)}
                    className={styles.karaokeBtn}
                  >
                    {primaryStatus?.muted ? (
                      <>
                        <VolumeOffRoundedIcon sx={{ fontSize: 14 }} />
                        <span>Tocando tú</span>
                      </>
                    ) : (
                      <>
                        <VolumeUpRoundedIcon sx={{ fontSize: 14 }} />
                        <span>Tocar yo</span>
                      </>
                    )}
                  </button>
                </header>
                <div className={styles.duoCanvasWrap}>
                  <InstrumentHeroStage
                    key={`duo-p-${primaryTrack.index}-${primaryKind}`}
                    track={primaryTrack}
                    timeline={timelines[primaryTrack.index]}
                    kind={primaryKind}
                    variant="duo"
                    guideLevel={guideLevel}
                    getPreciseClock={getPreciseClock}
                  />
                </div>
              </div>

              <div className={styles.duoDivider} aria-hidden="true" />

              <div className={styles.duoHalf}>
                <header className={styles.duoHeader}>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Cambiar segundo instrumento"
                      value={secondaryTrack.index}
                      onChange={(e) => {
                        const nextIdx = Number(e.target.value);
                        if (nextIdx === primaryTrack.index) {
                          setPrimaryIndex(secondaryTrack.index);
                        }
                        setSecondaryIndex(nextIdx);
                      }}
                      className={styles.duoTrackSelect}
                    >
                      {tracks.map((candidate) => (
                        <option key={candidate.index} value={candidate.index}>
                          {displayNames[candidate.index]}
                        </option>
                      ))}
                    </select>
                    <span className={styles.duoNoteText}>· {secondaryStatus?.noteText}</span>
                  </div>
                  <button
                    type="button"
                    aria-pressed={secondaryStatus?.muted}
                    onClick={() => onToggleMute(secondaryTrack.index)}
                    className={styles.karaokeBtn}
                  >
                    {secondaryStatus?.muted ? (
                      <>
                        <VolumeOffRoundedIcon sx={{ fontSize: 14 }} />
                        <span>Tocando tú</span>
                      </>
                    ) : (
                      <>
                        <VolumeUpRoundedIcon sx={{ fontSize: 14 }} />
                        <span>Tocar yo</span>
                      </>
                    )}
                  </button>
                </header>
                <div className={styles.duoCanvasWrap}>
                  <InstrumentHeroStage
                    key={`duo-s-${secondaryTrack.index}-${family(secondaryTrack)}`}
                    track={secondaryTrack}
                    timeline={timelines[secondaryTrack.index]}
                    kind={family(secondaryTrack)}
                    variant="duo"
                    guideLevel={guideLevel}
                    getPreciseClock={getPreciseClock}
                  />
                </div>
              </div>
            </div>

            <div className={styles.duoMiniStaffFloat}>
              <MiniStaffStrip
                timeline={timelines[primaryTrack.index]}
                kind={primaryKind}
                currentMeasure={currentMeasure}
                currentTick={currentTick}
                transposeSemitones={transposeSemitones}
                getPreciseClock={getPreciseClock}
                onSeekTick={onSeekTick}
              />
            </div>
          </>
        ) : usePerspectiveLayout ? (
          /* LAYOUT B: 1 foco Cuerdas PERSPECTIVA 3D (fiel a media_1798499631517_343d68e9.jpg) */
          <div className={styles.perspectiveGrid}>
            <div className={styles.perspectiveHeroCol}>
              <div className={styles.floatingHeroTag}>
                <select
                  aria-label="Cambiar instrumento protagonista"
                  value={primaryTrack.index}
                  onChange={(e) => setPrimaryIndex(Number(e.target.value))}
                  className={styles.duoTrackSelect}
                >
                  {tracks.map((candidate) => (
                    <option key={candidate.index} value={candidate.index}>
                      {displayNames[candidate.index]}
                    </option>
                  ))}
                </select>
                <span className={styles.liveBadge}>{primaryStatus?.noteText}</span>
                {tracks.length > 1 ? (
                  <button
                    type="button"
                    aria-pressed={primaryStatus?.muted}
                    onClick={() => onToggleMute(primaryTrack.index)}
                    className={styles.karaokeBtn}
                  >
                    {primaryStatus?.muted ? (
                      <VolumeOffRoundedIcon sx={{ fontSize: 14 }} />
                    ) : (
                      <VolumeUpRoundedIcon sx={{ fontSize: 14 }} />
                    )}
                    <span>{primaryStatus?.muted ? "Tocando tú" : "Tocar yo"}</span>
                  </button>
                ) : null}
              </div>
              <InstrumentHeroStage
                key={`persp-${primaryTrack.index}-${primaryKind}`}
                track={primaryTrack}
                timeline={timelines[primaryTrack.index]}
                kind={primaryKind}
                variant="perspective"
                guideLevel={guideLevel}
                getPreciseClock={getPreciseClock}
              />
            </div>

            <aside className={styles.perspectiveRightRail}>
              <MiniStaffStrip
                title={`${displayNames[primaryTrack.index]} solo`}
                timeline={timelines[primaryTrack.index]}
                kind={primaryKind}
                currentMeasure={currentMeasure}
                currentTick={currentTick}
                transposeSemitones={transposeSemitones}
                measuresToShow={3}
                getPreciseClock={getPreciseClock}
                onSeekTick={onSeekTick}
              />

              {companionTracks.length > 0 ? (
                <div className={styles.ensembleCard}>
                  <div className="mb-2.5 flex items-center justify-between text-[11px] text-[#7a6355]">
                    <strong className="font-bold tracking-[0.08em] text-[#2f2019] uppercase">
                      Ensamble en vivo
                    </strong>
                    <span>· {companionTracks.length} instrumentos</span>
                  </div>
                  <div className={styles.ensembleGrid}>
                    {companionTracks.map((item) => (
                      <button
                        key={item.track.index}
                        type="button"
                        data-sounding={item.sounding}
                        data-muted={item.muted}
                        onClick={() => setPrimaryIndex(item.track.index)}
                        className={styles.ensembleTile}
                      >
                        <div className={styles.ensembleThumbWrap}>
                          {item.thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.thumb.src}
                              alt=""
                              aria-hidden="true"
                              className={styles.ensembleThumbImg}
                            />
                          ) : (
                            <InstrumentIcon kind={item.kind} />
                          )}
                        </div>
                        <span className="max-w-full truncate text-[11px] font-semibold text-[#2d1f19]">
                          {item.name}
                        </span>
                        <span
                          className={`text-[10px] font-bold tabular-nums ${
                            item.sounding ? "text-[#9c4926]" : "text-[#8a7669]"
                          }`}
                        >
                          {item.noteText}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </aside>
          </div>
        ) : primaryIsPiano ? (
          /* LAYOUT C: 1 foco PIANO ancho de concierto */
          <div className={styles.pianoFocusLayout}>
            <div className={styles.floatingHeroTag}>
              <select
                aria-label="Cambiar instrumento protagonista"
                value={primaryTrack.index}
                onChange={(e) => setPrimaryIndex(Number(e.target.value))}
                className={styles.duoTrackSelect}
              >
                {tracks.map((candidate) => (
                  <option key={candidate.index} value={candidate.index}>
                    {displayNames[candidate.index]}
                  </option>
                ))}
              </select>
              <span className={styles.liveBadge}>{primaryStatus?.noteText}</span>
              {tracks.length > 1 ? (
                <button
                  type="button"
                  aria-pressed={primaryStatus?.muted}
                  onClick={() => onToggleMute(primaryTrack.index)}
                  className={styles.karaokeBtn}
                >
                  {primaryStatus?.muted ? (
                    <VolumeOffRoundedIcon sx={{ fontSize: 14 }} />
                  ) : (
                    <VolumeUpRoundedIcon sx={{ fontSize: 14 }} />
                  )}
                  <span>{primaryStatus?.muted ? "Tocando tú" : "Tocar yo"}</span>
                </button>
              ) : null}
            </div>
            <div className="min-h-0 flex-1">
              <InstrumentHeroStage
                key={`studio-${primaryTrack.index}-${primaryKind}`}
                track={primaryTrack}
                timeline={timelines[primaryTrack.index]}
                kind={primaryKind}
                variant="studio"
                guideLevel={guideLevel}
                getPreciseClock={getPreciseClock}
              />
            </div>
            <div className={styles.duoMiniStaffFloat}>
              <MiniStaffStrip
                timeline={timelines[primaryTrack.index]}
                kind={primaryKind}
                currentMeasure={currentMeasure}
                currentTick={currentTick}
                transposeSemitones={transposeSemitones}
                getPreciseClock={getPreciseClock}
                onSeekTick={onSeekTick}
              />
            </div>
          </div>
        ) : (
          /* LAYOUT A: 1 foco ESTUDIO (3 columnas abiertas: Carril + Lectura | Instrumento Hero | Orbita) */
          <div
            className={`${styles.studioThreeCol} ${
              companionTracks.length > 0 ? styles.studioThreeColWithOrbit : ""
            }`}
          >
            {/* Columna izquierda: Carril de notas / llaves + MiniStaffStrip */}
            <div className={styles.leftRailCol}>
              <div className="min-h-0 flex-1">
                <NoteHighwayCard
                  track={primaryTrack}
                  timeline={timelines[primaryTrack.index]}
                  kind={primaryKind}
                  guideLevel={guideLevel}
                  getPreciseClock={getPreciseClock}
                />
              </div>
              <div className="shrink-0">
                <MiniStaffStrip
                  timeline={timelines[primaryTrack.index]}
                  kind={primaryKind}
                  currentMeasure={currentMeasure}
                  currentTick={currentTick}
                  transposeSemitones={transposeSemitones}
                  getPreciseClock={getPreciseClock}
                  onSeekTick={onSeekTick}
                />
              </div>
            </div>

            {/* Columna central: Instrumento real Hero sin caja blanca */}
            <div className={styles.centerHeroCol}>
              <div className={styles.floatingHeroTag}>
                <InstrumentIcon kind={primaryKind} />
                <select
                  aria-label="Cambiar instrumento protagonista"
                  value={primaryTrack.index}
                  onChange={(e) => setPrimaryIndex(Number(e.target.value))}
                  className={styles.duoTrackSelect}
                >
                  {tracks.map((candidate) => (
                    <option key={candidate.index} value={candidate.index}>
                      {displayNames[candidate.index]}
                    </option>
                  ))}
                </select>
                <span className={styles.liveBadge}>{primaryStatus?.noteText}</span>
                {tracks.length > 1 ? (
                  <button
                    type="button"
                    aria-pressed={primaryStatus?.muted}
                    onClick={() => onToggleMute(primaryTrack.index)}
                    className={styles.karaokeBtn}
                  >
                    {primaryStatus?.muted ? (
                      <VolumeOffRoundedIcon sx={{ fontSize: 14 }} />
                    ) : (
                      <VolumeUpRoundedIcon sx={{ fontSize: 14 }} />
                    )}
                    <span>{primaryStatus?.muted ? "Tocando tú" : "Tocar yo"}</span>
                  </button>
                ) : null}
              </div>

              {primaryIsWind ? (
                <div className={styles.windCalloutCard}>
                  <strong className="font-serif text-sm text-[#261812]">
                    {displayNames[primaryTrack.index]} · {primaryStatus?.noteText}
                  </strong>
                  {primaryStatus?.transpositionBadge ? (
                    <span className="text-[11px] font-medium text-[#7c6455]">
                      Suena {primaryStatus.transpositionBadge.concert} (transpositor)
                    </span>
                  ) : null}
                </div>
              ) : null}

              <InstrumentHeroStage
                key={`studio-${primaryTrack.index}-${primaryKind}`}
                track={primaryTrack}
                timeline={timelines[primaryTrack.index]}
                kind={primaryKind}
                variant="studio"
                guideLevel={guideLevel}
                getPreciseClock={getPreciseClock}
              />
            </div>

            {/* Columna derecha: Arco orbital acustico con miniaturas reales */}
            {companionTracks.length > 0 ? (
              <aside className={styles.orbitColumn} aria-label="Conjunto orbital en vivo">
                {companionTracks.map((item) => (
                  <div
                    key={item.track.index}
                    className={styles.orbitItem}
                    data-sounding={item.sounding}
                    data-muted={item.muted}
                  >
                    <button
                      type="button"
                      onClick={() => setPrimaryIndex(item.track.index)}
                      title={`Enfocar ${item.name}`}
                      className={styles.orbitHalo}
                    >
                      {item.thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.thumb.src}
                          alt=""
                          aria-hidden="true"
                          className={item.thumb.className}
                        />
                      ) : (
                        <InstrumentIcon kind={item.kind} />
                      )}
                    </button>
                    <div className={styles.orbitCard}>
                      <button
                        type="button"
                        onClick={() => setPrimaryIndex(item.track.index)}
                        className="flex min-w-0 flex-1 items-center text-left text-xs"
                      >
                        <strong className="truncate text-[#241813]">{item.name}</strong>
                        <span className="mx-1 shrink-0 text-[#9b887d]">·</span>
                        <span
                          className={`shrink-0 ${
                            item.sounding ? styles.chipNote : styles.chipRest
                          }`}
                        >
                          {item.noteText}
                        </span>
                      </button>
                      <button
                        type="button"
                        title={`Comparar en Dúo con ${item.name}`}
                        onClick={() => {
                          setSecondaryIndex(item.track.index);
                          setStageMode("duo");
                        }}
                        className={styles.duoAddBtn}
                      >
                        + Dúo
                      </button>
                      <button
                        type="button"
                        className={styles.chipMuteBtn}
                        aria-pressed={item.muted}
                        aria-label={
                          item.muted ? `Activar sonido de ${item.name}` : `Silenciar ${item.name}`
                        }
                        onClick={() => onToggleMute(item.track.index)}
                      >
                        {item.muted ? (
                          <VolumeOffRoundedIcon sx={{ fontSize: 15 }} />
                        ) : (
                          <VolumeUpRoundedIcon sx={{ fontSize: 15 }} />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </aside>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
