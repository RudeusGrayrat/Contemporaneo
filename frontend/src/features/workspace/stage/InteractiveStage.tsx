"use client";

import VolumeOffRoundedIcon from "@mui/icons-material/VolumeOffRounded";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import { useMemo, useState, useRef, useEffect, type ReactNode } from "react";
import InstrumentIcon from "../components/InstrumentIcon";
import InstrumentSelect, { type ChangeInstrument } from "../components/InstrumentSelect";
import { captions, family, type Kind } from "../components/instrumentFamily";
import { partName } from "../components/PartPicker";
import { guideTick } from "../player/AlphaTabPlayerController";
import type { PlayerSnapshot, PlayerTrack, ScoreSection } from "../player/AlphaTabPlayerController";
import InstrumentHeroStage from "./InstrumentHeroStage";
import MiniStaffStrip from "./MiniStaffStrip";
import type { GuideLevel } from "./NoteHighwayCard";
import { queryTrackOrbitStatus, type PreciseClockState, type TrackTimeline } from "./scoreTimeline";
import { ASSET_URLS, isStringKind, isWindKind, pitchName } from "./stageAssets";
import styles from "./stage.module.css";

export type StageMode = "focus" | "ensemble";

function isConcertGrand(track: PlayerTrack) {
  return family(track) === "piano" && (track.practiceInstrument === "piano" || track.program <= 3);
}

export function Thumbnail({ kind, track }: { kind: Kind; track: PlayerTrack }) {
  if (kind === "piano" && !isConcertGrand(track)) return <InstrumentIcon kind="piano" />;
  if (kind === "notes") return <InstrumentIcon kind={kind} />;
  const src =
    kind === "piano"
      ? "/workspace/piano-grand.webp"
      : kind === "electricGuitar"
        ? "/workspace/electric-guitar-small.webp"
        : kind === "flute" || kind === "clarinet"
          ? ASSET_URLS[kind]
          : "/workspace/" + kind + "-small.webp";
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" data-kind={kind} />;
}

const BUBBLE_SLOTS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[89, 25]],
  2: [
    [10, 27],
    [89, 27],
  ],
  3: [
    [10, 28],
    [77, 22],
    [89.5, 29],
  ],
  4: [
    [8.5, 30],
    [19.5, 21],
    [78, 22],
    [89.5, 30],
  ],
  5: [
    [8.5, 32],
    [19.5, 21.5],
    [68, 24.5],
    [79.5, 20.5],
    [90.5, 29],
  ],
};

function shortBubbleLabel(label: string) {
  return label.replace(/\s+en\s+(?:Si♭|Sib|La|Do|Fa|Sol|Mi♭|Mib)$/i, "");
}

function pickDefaultPrimary(tracks: PlayerTrack[]): number {
  if (!tracks.length) return 0;
  const violin = tracks.find((t) => family({ ...t, practiceInstrument: null }) === "violin");
  if (violin) return violin.index;
  const guitar = tracks.find((t) => family({ ...t, practiceInstrument: null }) === "guitar");
  if (guitar) return guitar.index;
  return tracks[0].index;
}

function buildEffectiveSections(
  explicitSections: ScoreSection[],
  timeline: TrackTimeline | undefined,
): ScoreSection[] {
  if (explicitSections.length > 0) return explicitSections;
  const measures = timeline?.measures ?? [];
  if (measures.length < 6) return [];

  const count = measures.length >= 12 ? 4 : 3;
  const step = Math.max(2, Math.floor(measures.length / count));
  const generated: ScoreSection[] = [];
  for (let i = 0; i < count; i += 1) {
    const m = measures[Math.min(measures.length - 1, i * step)];
    if (m && !generated.some((g) => g.measure === m.measure)) {
      generated.push({
        id: `auto-${m.measure}`,
        label: `Compás ${m.measure}`,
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
  hasSolo: boolean,
) {
  const kind = family(track);
  const wind = isWindKind(kind);
  const tick = guideTick(snapshot);
  const { active, upcoming } = queryTrackOrbitStatus(timeline, tick);
  const nextNote = upcoming[0];
  const muted = track.muted || track.volume === 0 || (!track.solo && hasSolo);
  const sounding = active.length > 0 && !muted && snapshot.isPlaying;
  const label = (notes: typeof active) =>
    Array.from(
      new Set(notes.map((n) => pitchName((wind ? n.writtenMidi : n.midi) + snapshot.transposeSemitones))),
    )
      .slice(0, 2)
      .join("+");
  const noteText = active.length ? label(active) : nextNote ? `c.${nextNote.measure}` : "—";

  const firstActive = active[0];
  const transpositionBadge =
    firstActive && firstActive.writtenMidi !== firstActive.midi
      ? {
          written: pitchName(firstActive.writtenMidi + snapshot.transposeSemitones),
          concert: pitchName(firstActive.midi + snapshot.transposeSemitones),
        }
      : null;

  return {
    kind,
    sounding,
    noteText,
    transpositionBadge,
    energy: sounding ? Math.max(...active.map((n) => n.dynamic ?? 4)) / 7 : 0,
    muted: track.muted || track.volume === 0,
    inaudible: muted,
    current: active.length ? noteText : "—",
    next: label(upcoming) || "—",
    unplayable: isStringKind(kind) && active.some((n) => n.stringRow === null),
  };
}

// Owned by the workspace so switching to sheet music does not reset the stage.
export function useStageView() {
  const [requestedMode, setStageMode] = useState<StageMode>("focus");
  const [showStaff, setShowStaff] = useState(false);
  const [diagrams, setDiagrams] = useState(false);
  const [guideLevel, setGuide] = useState<GuideLevel>(() => {
    try {
      return sessionStorage.getItem("workspace.guide") === "pro" ? "pro" : "beginner";
    } catch {
      return "beginner";
    }
  });
  function setGuideLevel(level: GuideLevel) {
    setGuide(level);
    try {
      sessionStorage.setItem("workspace.guide", level);
    } catch {}
  }
  const [selectedPrimary, setPrimaryIndex] = useState<number | null>(null);
  return {
    requestedMode,
    setStageMode,
    showStaff,
    setShowStaff,
    diagrams,
    setDiagrams,
    guideLevel,
    setGuideLevel,
    selectedPrimary,
    setPrimaryIndex,
  };
}

export default function InteractiveStage({
  view,
  snapshot,
  getPreciseClock,
  youtubeUrl,
  exitButton,
  ensembleFallback,
  onSeekTick,
  onToggleMute,
  onInstrument,
  onPlayIfPaused,
}: {
  view: ReturnType<typeof useStageView>;
  snapshot: PlayerSnapshot;
  getPreciseClock: () => PreciseClockState;
  youtubeUrl?: string | null;
  exitButton?: ReactNode;
  ensembleFallback: ReactNode;
  onSeekTick: (tick: number) => void;
  onInstrument: ChangeInstrument;
  onToggleMute: (trackIndex: number) => void;
  onPlayIfPaused: () => void;
}) {
  const { tracks, timelines, currentMeasure, transposeSemitones } = snapshot;
  const currentTick = guideTick(snapshot);
  const hasSolo = tracks.some((track) => track.solo);
  const {
    requestedMode,
    setStageMode,
    showStaff,
    setShowStaff,
    diagrams,
    setDiagrams,
    guideLevel,
    setGuideLevel,
    selectedPrimary,
    setPrimaryIndex,
  } = view;
  const [showVideo, setShowVideo] = useState(false);

  const stageMode: StageMode = tracks.length < 2 ? "focus" : requestedMode;
  const resolvedPrimaryIndex =
    selectedPrimary !== null && tracks.some((t) => t.index === selectedPrimary)
      ? selectedPrimary
      : pickDefaultPrimary(tracks);

  const primary = tracks.find((t) => t.index === resolvedPrimaryIndex) ?? tracks[0];
  const timeline = timelines[resolvedPrimaryIndex];
  const sections = useMemo(
    () => buildEffectiveSections(snapshot.sections, timeline),
    [snapshot.sections, timeline],
  );
  const activeSection = sections.findLast((section) => section.measure <= currentMeasure);
  const hero = useRef<HTMLDivElement>(null);
  const origin = useRef<DOMRect | null>(null);
  const outgoing = useRef<{ index: number; layer: HTMLElement } | null>(null);
  const ensemble = stageMode === "ensemble";
  const pro = guideLevel === "pro";

  useEffect(() => {
    const old = outgoing.current;
    outgoing.current = null;
    if (!old) return;
    const stage = hero.current?.parentElement;
    const destination = stage?.querySelector('[data-index="' + old.index + '"]');
    if (!stage || !destination || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = old.layer;
    const to = destination.getBoundingClientRect();
    const stageBox = stage.getBoundingClientRect();
    const dx = to.x + to.width / 2 - stageBox.x - stageBox.width / 2;
    const dy = to.y + to.height / 2 - stageBox.y - stageBox.height / 2;
    stage.appendChild(layer);
    const motion = layer.animate(
      [
        { translate: "0 0", scale: 1, opacity: 0.9 },
        { translate: dx + "px " + dy + "px", scale: 0.06, opacity: 0 },
      ],
      { easing: "cubic-bezier(.25,1,.33,1)", duration: 450, fill: "forwards" },
    );
    motion.onfinish = () => layer.remove();
    return () => {
      motion.cancel();
      layer.remove();
    };
  }, [resolvedPrimaryIndex, ensemble]);

  useEffect(() => {
    const el = hero.current;
    const from = origin.current;
    origin.current = null;
    if (!el || !from || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = el.getBoundingClientRect();
    const x = from.x + from.width / 2 - to.x - to.width / 2;
    const y = from.y + from.height / 2 - to.y - to.height / 2;
    const flight = el.animate(
      [
        { transform: "translate(" + x + "px," + y + "px) scale(.09)", opacity: 0.35 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 450, easing: "cubic-bezier(.25,1,.33,1)" },
    );
    return () => flight.cancel();
  }, [resolvedPrimaryIndex, ensemble, timeline?.kind]);

  if (!primary)
    return (
      <div role="status" className={styles.loading}>
        Preparando instrumentos…
      </div>
    );
  const info = getTrackStatusInfo(primary, timeline, snapshot, hasSolo);
  const companions = ensemble ? tracks : tracks.filter((track) => track.index !== primary.index);
  const compactOrbit = companions.length > 5;
  const grand = isConcertGrand(primary);
  const name = primary.practiceInstrument ? captions[info.kind] : partName(primary, tracks);
  const trackButtons = companions.map((track, index) => {
    const status = getTrackStatusInfo(track, timelines[track.index], snapshot, hasSolo);
    const label = track.practiceInstrument
      ? captions[status.kind] + " · " + partName(track, tracks)
      : partName(track, tracks);
    const arch = Math.abs(index - (companions.length - 1) / 2);
    const slot = !ensemble && !compactOrbit ? BUBBLE_SLOTS[companions.length]?.[index] : undefined;
    return (
      <button
        key={track.index}
        type="button"
        aria-label={"Enfocar " + label}
        data-index={track.index}
        data-playing={status.sounding}
        data-muted={status.inaudible}
        style={
          {
            "--energy": status.energy,
            "--lift": Math.min(45, arch * arch * 11) + "px",
            ...(slot ? { "--bx": slot[0] + "%", "--by": slot[1] + "%" } : {}),
          } as React.CSSProperties
        }
        onClick={(event) => {
          const layer = hero.current?.querySelector<HTMLElement>("." + styles.photo);
          if (layer && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
            outgoing.current = {
              index: primary.index,
              layer: layer.cloneNode(false) as HTMLElement,
            };
          }
          origin.current = event.currentTarget.getBoundingClientRect();
          setPrimaryIndex(track.index);
          setStageMode("focus");
        }}
      >
        <span className={styles.resonance}>
          <Thumbnail kind={status.kind} track={track} />
        </span>
        <span className={styles.trackName}>{slot ? shortBubbleLabel(label) : label}</span>
        <span className={styles.pitch} data-chord={status.kind === "piano"}>
          {status.inaudible ? "Silencio" : status.noteText}
        </span>
      </button>
    );
  });
  return (
    <div className={styles.stage} data-staff={showStaff} data-kind={info.kind} data-pro={pro}>
      <div className={styles.toolbar}>
        {tracks.length > 1 && (
          <div className={styles.switch} role="group" aria-label="Escala del escenario">
            <button type="button" aria-pressed={!ensemble} onClick={() => setStageMode("focus")}>
              Foco
            </button>
            <button
              type="button"
              aria-pressed={ensemble}
              onClick={() => {
                setStageMode("ensemble");
                setDiagrams(false);
              }}
            >
              Orquesta
            </button>
          </div>
        )}
        <nav aria-label="Secciones de la obra" className={styles.sections}>
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              aria-current={section === activeSection ? "step" : undefined}
              onClick={() => {
                onSeekTick(section.tick);
                onPlayIfPaused();
              }}
            >
              {section.label.replace(" - ", " · ")}
            </button>
          ))}
        </nav>
        <div className={styles.right}>
          {ensemble ? (
            <button type="button" aria-pressed={diagrams} onClick={() => setDiagrams(!diagrams)}>
              Diagramas
            </button>
          ) : (
            <div className={styles.switch} role="group" aria-label="Nivel de guía visual">
              <button
                type="button"
                aria-pressed={!pro}
                title={info.kind === "piano" ? "Cintas de 3 s, notas y digitación disponible" : "Digitación, trayectorias y reloj de la próxima nota"}
                onClick={() => setGuideLevel("beginner")}
              >
                Principiante
              </button>
              <button
                type="button"
                aria-pressed={pro}
                title={info.kind === "piano" ? "Cintas de 1,5 s sin nombres ni digitación" : "Contacto y punto de anticipación sin numeración"}
                onClick={() => setGuideLevel("pro")}
              >
                Pro
              </button>
            </div>
          )}
          {exitButton}
        </div>
      </div>
      {ensemble ? (
        diagrams ? (
          <div className={styles.diagrams}>{ensembleFallback}</div>
        ) : (
          <div className={styles.orchestra}>{trackButtons}</div>
        )
      ) : (
        <>
          <div ref={hero} className={styles.hero}>
            <InstrumentHeroStage
              key={primary.index + info.kind}
              kind={info.kind}
              playing={snapshot.isPlaying}
              grand={grand}
              pro={pro}
              timeline={timeline}
              getPreciseClock={getPreciseClock}
              label={name + " · Actual " + info.current + " · Siguiente " + info.next}
            />
          </div>
          {!!companions.length && (
            <div
              className={styles.orbit}
              data-many={compactOrbit}
              aria-label="Instrumentos acompañantes"
              role="group"
            >
              {trackButtons}
            </div>
          )}
          <div className={styles.readout} aria-hidden="true">
            <strong>{name}</strong>
            <span title="Actual">{info.current}</span>
            {!pro && <span title="Siguiente">{info.next}</span>}
            {info.transpositionBadge && <small>Suena {info.transpositionBadge.concert}</small>}
            {info.unplayable && <small>Fuera de registro</small>}
            {info.inaudible && <small>Silencio</small>}
          </div>
        </>
      )}
      {showVideo && youtubeUrl && (
        <iframe className={styles.video} src={youtubeUrl} title="Video guía" allowFullScreen />
      )}
      <div className={styles.footer}>
        <button type="button" aria-pressed={showStaff} onClick={() => setShowStaff(!showStaff)}>
          <span aria-hidden="true">♪ </span>
          {showStaff ? "Ocultar compás" : "Ver compás"}
        </button>
        {youtubeUrl && (
          <button type="button" aria-pressed={showVideo} onClick={() => setShowVideo(!showVideo)}>
            Video
          </button>
        )}
        {!ensemble && (
          <div className={styles.sound}>
            <InstrumentSelect track={primary} onChange={onInstrument} disabled={!snapshot.isPlayerReady} />
            <button
              type="button"
              onClick={() => onToggleMute(primary.index)}
              aria-pressed={primary.muted}
              aria-label={primary.muted ? "Volver a escuchar " + name : "Tocar yo"}
              title={primary.muted ? "Activar pista" : "Silenciar esta pista para tocarla tú"}
            >
              {primary.muted ? <VolumeOffRoundedIcon /> : <VolumeUpRoundedIcon />}
              <span>Tocar yo</span>
            </button>
          </div>
        )}
      </div>
      <div className={styles.staff} aria-hidden={!showStaff}>
        {showStaff && (
          <MiniStaffStrip
            timeline={timeline}
            kind={info.kind}
            pro={pro}
            currentMeasure={currentMeasure}
            currentTick={currentTick}
            transposeSemitones={transposeSemitones}
            getPreciseClock={getPreciseClock}
            onSeekTick={onSeekTick}
          />
        )}
      </div>
    </div>
  );
}
