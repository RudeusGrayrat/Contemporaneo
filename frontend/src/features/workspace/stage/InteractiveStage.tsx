"use client";

import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import VolumeOffRoundedIcon from "@mui/icons-material/VolumeOffRounded";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import { useCallback, useMemo, useState, useRef, useEffect, type ReactNode } from "react";
import InstrumentIcon from "../components/InstrumentIcon";
import InstrumentSelect, { type ChangeInstrument } from "../components/InstrumentSelect";
import { captions, family, keyboardTimbreLabel, type Kind } from "../components/instrumentFamily";
import { partName } from "../components/PartPicker";
import { guideTick } from "../player/AlphaTabPlayerController";
import type { PlayerSnapshot, PlayerTrack, ScoreSection } from "../player/AlphaTabPlayerController";
import { DRUM_LABELS, drumPieceForMidi } from "./drumStudy";
import InstrumentHeroStage from "./InstrumentHeroStage";
import MiniStaffStrip from "./MiniStaffStrip";
import type { GuideLevel } from "./NoteHighwayCard";
import { fingeringProvenance, queryTrackOrbitStatus, type PreciseClockState, type TrackTimeline } from "./scoreTimeline";
import { ASSET_URLS, isStringKind, isWindKind, pitchName } from "./stageAssets";
import styles from "./stage.module.css";

export type StageMode = "focus" | "duo" | "ensemble";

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
        : kind === "electricBass"
          ? "/workspace/electric-bass-small.webp"
          : kind === "drums"
            ? "/workspace/drums-small.webp"
            : kind === "flute" || kind === "clarinet"
              ? ASSET_URLS[kind]
              : "/workspace/" + kind + "-small.webp";
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" data-kind={kind} />;
}

const ARC_SLOTS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[84, 24]],
  2: [
    [14, 26],
    [86, 26],
  ],
  3: [
    [14, 27],
    [50, 19],
    [86, 27],
  ],
  4: [
    [11, 29],
    [28, 20],
    [72, 20],
    [89, 29],
  ],
  5: [
    [10, 31],
    [24, 21],
    [50, 18],
    [76, 21],
    [90, 31],
  ],
};

// Keep center-top clear when drums or grand piano occupy the upper middle area.
const ARC_SLOTS_SIDE: Record<number, readonly (readonly [number, number])[]> = {
  1: [[85, 25]],
  2: [
    [13, 25],
    [87, 25],
  ],
  3: [
    [12, 26],
    [24, 19],
    [86, 25],
  ],
  4: [
    [12, 25],
    [24, 20],
    [76, 20],
    [88, 25],
  ],
  5: [
    [10, 29],
    [20, 20],
    [74, 19],
    [84, 24],
    [91, 31],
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

function ensembleSlot(kind: Kind, index: number, total: number): [number, number, boolean] {
  if (kind === "drums") return [50, 28, true];
  const presets: Array<[number, number]> = [
    [22, 42],
    [78, 42],
    [30, 74],
    [70, 74],
    [50, 78],
    [16, 62],
    [84, 62],
  ];
  if (kind === "piano" || kind === "flute" || kind === "clarinet") return [21, 44, false];
  if (kind === "electricBass" || kind === "bass") return [79, 44, false];
  if (total === 2) return [index === 0 ? 32 : 68, 56, false];
  const p = presets[index % presets.length];
  return [p[0], p[1], false];
}

function getTrackStatusInfo(
  track: PlayerTrack,
  timeline: TrackTimeline | undefined,
  snapshot: PlayerSnapshot,
  hasSolo: boolean,
) {
  const kind = family(track);
  const wind = isWindKind(kind);
  const drums = kind === "drums";
  const tick = guideTick(snapshot);
  const { active, upcoming } = queryTrackOrbitStatus(timeline, tick);
  const nextNote = upcoming[0];
  const muted = track.muted || track.volume === 0 || (!track.solo && hasSolo);
  const sounding = active.length > 0 && !muted && snapshot.isPlaying;
  const label = (notes: typeof active) =>
    drums
      ? Array.from(new Set(notes.map((n) => DRUM_LABELS[drumPieceForMidi(n.midi)])))
          .slice(0, 2)
          .join("+")
      : Array.from(
          new Set(notes.map((n) => pitchName((wind ? n.writtenMidi : n.midi) + snapshot.transposeSemitones))),
        )
          .slice(0, 2)
          .join("+");
  const noteText = active.length ? label(active) : nextNote ? `c.${nextNote.measure}` : "—";

  const firstActive = active[0];
  const transpositionBadge =
    !drums && firstActive && firstActive.writtenMidi !== firstActive.midi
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
  const [secondaryPrimary, setSecondaryIndex] = useState<number | null>(null);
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
    secondaryPrimary,
    setSecondaryIndex,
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
  onCapo,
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
  onCapo?: (trackIndex: number, capo: number) => void;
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
    secondaryPrimary,
    setSecondaryIndex,
  } = view;
  const [showVideo, setShowVideo] = useState(false);

  const stageMode: StageMode = tracks.length < 2 ? "focus" : requestedMode;
  const resolvedPrimaryIndex =
    selectedPrimary !== null && tracks.some((t) => t.index === selectedPrimary)
      ? selectedPrimary
      : pickDefaultPrimary(tracks);
  const resolvedSecondaryIndex =
    secondaryPrimary !== null &&
    secondaryPrimary !== resolvedPrimaryIndex &&
    tracks.some((t) => t.index === secondaryPrimary)
      ? secondaryPrimary
      : (tracks.find((t) => t.index !== resolvedPrimaryIndex)?.index ?? resolvedPrimaryIndex);

  const primary = tracks.find((t) => t.index === resolvedPrimaryIndex) ?? tracks[0];
  const secondary = tracks.find((t) => t.index === resolvedSecondaryIndex) ?? primary;
  const timeline = timelines[resolvedPrimaryIndex];
  const secondaryTimeline = timelines[resolvedSecondaryIndex];
  const fingering = useMemo(() => fingeringProvenance(timeline), [timeline]);
  const sections = useMemo(
    () => buildEffectiveSections(snapshot.sections, timeline),
    [snapshot.sections, timeline],
  );
  const activeSection = sections.findLast((section) => section.measure <= currentMeasure);
  const hero = useRef<HTMLDivElement>(null);
  const origin = useRef<DOMRect | null>(null);
  const directionRef = useRef<-1 | 0 | 1>(0);
  const outgoing = useRef<{ index: number; layer: HTMLElement } | null>(null);
  const ensemble = stageMode === "ensemble";
  const duo = stageMode === "duo" && tracks.length > 1;
  const pro = guideLevel === "pro";

  const focusTrack = useCallback(
    (nextIndex: number, fromElement?: HTMLElement | null, dir: -1 | 0 | 1 = 0) => {
      if (nextIndex === resolvedPrimaryIndex && stageMode === "focus") return;
      const layer = hero.current?.querySelector<HTMLElement>("." + styles.photo);
      if (layer && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        outgoing.current = {
          index: resolvedPrimaryIndex,
          layer: layer.cloneNode(false) as HTMLElement,
        };
      }
      origin.current = fromElement ? fromElement.getBoundingClientRect() : null;
      directionRef.current = dir;
      setPrimaryIndex(nextIndex);
      setStageMode("focus");
    },
    [resolvedPrimaryIndex, stageMode, setPrimaryIndex, setStageMode],
  );

  const primaryPos = Math.max(
    0,
    tracks.findIndex((t) => t.index === resolvedPrimaryIndex),
  );
  const prevTrack = tracks.length > 1 ? tracks[(primaryPos - 1 + tracks.length) % tracks.length] : null;
  const nextTrack = tracks.length > 1 ? tracks[(primaryPos + 1) % tracks.length] : null;

  useEffect(() => {
    if (stageMode !== "focus" || tracks.length < 2) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (event.key === "ArrowLeft" && prevTrack) {
        event.preventDefault();
        focusTrack(prevTrack.index, null, -1);
      } else if (event.key === "ArrowRight" && nextTrack) {
        event.preventDefault();
        focusTrack(nextTrack.index, null, 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stageMode, tracks.length, prevTrack, nextTrack, focusTrack]);

  useEffect(() => {
    const old = outgoing.current;
    outgoing.current = null;
    if (!old) return;
    const stage = hero.current?.parentElement;
    const destination = stage?.querySelector('[data-index="' + old.index + '"]');
    if (!stage || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = old.layer;
    stage.appendChild(layer);
    const motion = destination
      ? (() => {
          const to = destination.getBoundingClientRect();
          const stageBox = stage.getBoundingClientRect();
          const dx = to.x + to.width / 2 - stageBox.x - stageBox.width / 2;
          const dy = to.y + to.height / 2 - stageBox.y - stageBox.height / 2;
          return layer.animate(
            [
              { translate: "0 0", scale: 1, opacity: 0.9 },
              { translate: dx + "px " + dy + "px", scale: 0.14, opacity: 0 },
            ],
            { easing: "cubic-bezier(.22,1,.36,1)", duration: 420, fill: "forwards" },
          );
        })()
      : layer.animate(
          [
            { translate: "0 0", scale: 1, opacity: 0.8 },
            { translate: "0 -36px", scale: 0.65, opacity: 0 },
          ],
          { easing: "cubic-bezier(.22,1,.36,1)", duration: 360, fill: "forwards" },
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
    const dir = directionRef.current;
    origin.current = null;
    directionRef.current = 0;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (from) {
      const to = el.getBoundingClientRect();
      const x = from.x + from.width / 2 - to.x - to.width / 2;
      const y = from.y + from.height / 2 - to.y - to.height / 2;
      const flight = el.animate(
        [
          {
            transform: "translate(" + x + "px," + y + "px) scale(.38) perspective(900px) rotateX(12deg)",
            opacity: 0.35,
          },
          { transform: "none", opacity: 1 },
        ],
        { duration: 460, easing: "cubic-bezier(.22,1,.36,1)" },
      );
      return () => flight.cancel();
    }
    if (dir !== 0) {
      const slide = el.animate(
        [
          {
            transform: "translate(" + dir * 110 + "px,-32px) scale(.72)",
            opacity: 0.25,
          },
          { transform: "none", opacity: 1 },
        ],
        { duration: 400, easing: "cubic-bezier(.22,1,.36,1)" },
      );
      return () => slide.cancel();
    }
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
  const secondaryInfo = getTrackStatusInfo(secondary, secondaryTimeline, snapshot, hasSolo);
  const grand = isConcertGrand(primary);
  const secondaryGrand = isConcertGrand(secondary);
  const keyboardTimbre = keyboardTimbreLabel(primary);
  const activeCapo =
    (info.kind === "guitar" || info.kind === "electricGuitar") && (timeline?.capo ?? 0) > 0
      ? timeline!.capo!
      : 0;
  const name = primary.practiceInstrument ? captions[info.kind] : partName(primary, tracks);
  const secondaryName = secondary.practiceInstrument
    ? captions[secondaryInfo.kind]
    : partName(secondary, tracks);

  // Deduplicate spatial slots in ensemble mode while preserving role-based anchor positions.
  const usedSlots = new Set<string>();
  const ensembleNodes = tracks.map((track, index) => {
    const status = getTrackStatusInfo(track, timelines[track.index], snapshot, hasSolo);
    const label = track.practiceInstrument
      ? captions[status.kind] + " · " + partName(track, tracks)
      : partName(track, tracks);
    let [ex, ey, isRiser] = ensembleSlot(status.kind, index, tracks.length);
    const slotKey = `${Math.round(ex / 8)}-${Math.round(ey / 8)}`;
    if (usedSlots.has(slotKey)) {
      const spread = [
        [28, 72],
        [72, 72],
        [50, 79],
        [17, 58],
        [83, 58],
        [35, 36],
        [65, 36],
      ];
      for (const cand of spread) {
        const k = `${Math.round(cand[0] / 8)}-${Math.round(cand[1] / 8)}`;
        if (!usedSlots.has(k)) {
          ex = cand[0];
          ey = cand[1];
          isRiser = false;
          break;
        }
      }
    }
    usedSlots.add(`${Math.round(ex / 8)}-${Math.round(ey / 8)}`);
    return (
      <div
        key={track.index}
        className={styles.ensembleNode}
        data-playing={status.sounding}
        data-muted={status.inaudible}
        data-riser={isRiser}
        style={
          {
            "--ex": ex + "%",
            "--ey": ey + "%",
            "--energy": status.energy,
          } as React.CSSProperties
        }
      >
        <button
          type="button"
          className={styles.ensembleFocusBtn}
          aria-label={"Enfocar " + label}
          onClick={(event) => focusTrack(track.index, event.currentTarget)}
        >
          <span className={styles.floorWave} aria-hidden="true" />
          <span className={styles.resonance}>
            <Thumbnail kind={status.kind} track={track} />
          </span>
        </button>
        <button
          type="button"
          className={status.inaudible ? styles.mutedPill : styles.ensemblePill}
          aria-pressed={track.muted}
          title={track.muted ? "Volver a escuchar esta pista" : "Silenciar para tocar encima"}
          onClick={() => onToggleMute(track.index)}
        >
          {status.inaudible ? `${label} · Tocar yo (silenciada)` : label}
        </button>
      </div>
    );
  });

  const arcTable = info.kind === "drums" || grand ? ARC_SLOTS_SIDE : ARC_SLOTS;
  const trackButtons = companions.map((track, index) => {
    const status = getTrackStatusInfo(track, timelines[track.index], snapshot, hasSolo);
    const label = track.practiceInstrument
      ? captions[status.kind] + " · " + partName(track, tracks)
      : partName(track, tracks);
    const arch = Math.abs(index - (companions.length - 1) / 2);
    const slot = !ensemble && !compactOrbit ? arcTable[companions.length]?.[index] : undefined;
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
        onClick={(event) => focusTrack(track.index, event.currentTarget)}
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
            <button type="button" aria-pressed={!ensemble && !duo} onClick={() => setStageMode("focus")}>
              Foco
            </button>
            <button type="button" aria-pressed={duo} onClick={() => setStageMode("duo")}>
              Dúo
            </button>
            <button
              type="button"
              aria-pressed={ensemble}
              onClick={() => {
                setStageMode("ensemble");
                setDiagrams(false);
              }}
            >
              Escenario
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
          <div className={styles.ensembleArena} role="group" aria-label="Escenario de ensamble">
            <svg className={styles.arenaRings} viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
              <ellipse cx="600" cy="405" rx="515" ry="262" />
              <ellipse cx="600" cy="400" rx="372" ry="188" />
              <ellipse cx="600" cy="395" rx="224" ry="112" />
            </svg>
            {ensembleNodes}
            <p className={styles.arenaHint}>
              Toca un instrumento para traerlo al frente · Toca su etiqueta para silenciar
            </p>
          </div>
        )
      ) : duo ? (
        <div className={styles.duoGrid}>
          <section className={styles.duoCard} aria-label={name}>
            <div className={styles.duoHeader}>
              <strong>{name}</strong>
              <span className={styles.duoNote}>{info.inaudible ? "Silencio" : info.current}</span>
              <button
                type="button"
                aria-pressed={primary.muted}
                onClick={() => onToggleMute(primary.index)}
              >
                {primary.muted ? <VolumeOffRoundedIcon fontSize="inherit" /> : <VolumeUpRoundedIcon fontSize="inherit" />}
                <span>Tocar yo</span>
              </button>
            </div>
            <div className={styles.duoHero}>
              <InstrumentHeroStage
                key={"duo-a-" + primary.index + info.kind}
                kind={info.kind}
                playing={snapshot.isPlaying}
                grand={grand}
                pro={pro}
                timeline={timeline}
                getPreciseClock={getPreciseClock}
                label={name + " · Actual " + info.current}
              />
            </div>
          </section>
          <section className={styles.duoCard} aria-label={secondaryName}>
            <div className={styles.duoHeader}>
              <select
                className={styles.duoTrackSelect}
                aria-label="Elegir segundo instrumento"
                value={secondary.index}
                onChange={(e) => setSecondaryIndex(Number(e.target.value))}
              >
                {tracks
                  .filter((t) => t.index !== primary.index)
                  .map((t) => (
                    <option key={t.index} value={t.index}>
                      {partName(t, tracks)}
                    </option>
                  ))}
              </select>
              <span className={styles.duoNote}>{secondaryInfo.inaudible ? "Silencio" : secondaryInfo.current}</span>
              <button
                type="button"
                aria-pressed={secondary.muted}
                onClick={() => onToggleMute(secondary.index)}
              >
                {secondary.muted ? <VolumeOffRoundedIcon fontSize="inherit" /> : <VolumeUpRoundedIcon fontSize="inherit" />}
                <span>Tocar yo</span>
              </button>
            </div>
            <div className={styles.duoHero}>
              <InstrumentHeroStage
                key={"duo-b-" + secondary.index + secondaryInfo.kind}
                kind={secondaryInfo.kind}
                playing={snapshot.isPlaying}
                grand={secondaryGrand}
                pro={pro}
                timeline={secondaryTimeline}
                getPreciseClock={getPreciseClock}
                label={secondaryName + " · Actual " + secondaryInfo.current}
              />
            </div>
          </section>
        </div>
      ) : (
        <>
          {tracks.length > 1 && (
            <svg className={styles.focusArc} viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
              <ellipse cx="600" cy="360" rx="540" ry="205" />
              <ellipse cx="600" cy="340" rx="390" ry="145" />
            </svg>
          )}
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
          {prevTrack && nextTrack && (
            <>
              <button
                type="button"
                className={styles.carouselNav}
                data-side="prev"
                aria-label={"Instrumento anterior: " + partName(prevTrack, tracks)}
                title={partName(prevTrack, tracks)}
                onClick={() => focusTrack(prevTrack.index, null, -1)}
              >
                <ChevronLeftRoundedIcon />
              </button>
              <button
                type="button"
                className={styles.carouselNav}
                data-side="next"
                aria-label={"Siguiente instrumento: " + partName(nextTrack, tracks)}
                title={partName(nextTrack, tracks)}
                onClick={() => focusTrack(nextTrack.index, null, 1)}
              >
                <ChevronRightRoundedIcon />
              </button>
            </>
          )}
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
            {keyboardTimbre && <small>{keyboardTimbre}</small>}
            {activeCapo > 0 && <small>Capo {activeCapo}</small>}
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
        {!ensemble && !duo && (
          <div className={styles.sound}>
            {fingering && (
              <details className={styles.fingeringNotice}>
                <summary>{activeCapo > 0 ? `Capo ${activeCapo} · ` : ""}{fingering === "source" ? "Posiciones de la partitura" : fingering === "mixed" ? "Digitación mixta" : "Digitación sugerida"}</summary>
                <p>{activeCapo > 0 ? `Cejilla visual colocada en el traste ${activeCapo}; los números sobre el mástil son relativos a la cejilla (0 = cuerda apoyada en el capo). ` : ""}{snapshot.partsWithoutTuning.includes(primary.index) ? "La partitura no declara una afinación; se conservaron sus notas, pero no se usaron sus indicaciones de cuerda y traste para reproducirla. " : ""}{fingering === "source" ? "Estas posiciones se importaron de la partitura; no implica que se hayan revisado." : "Algunas posiciones las propone el sistema y pueden necesitar revisión."} Comprueba la afinación y la cejilla antes de practicar.</p>
              </details>
            )}
            {(info.kind === "guitar" || info.kind === "electricGuitar") && onCapo && (
              <select
                className={styles.capoSelect}
                aria-label="Capotraste"
                title="Cambia la posición del capotraste en el mástil sin alterar el tono de la banda."
                value={activeCapo}
                onChange={(event) => onCapo(primary.index, Number(event.target.value))}
              >
                <option value={0}>Sin capo</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((fret) => (
                  <option key={fret} value={fret}>
                    Capo {fret}
                  </option>
                ))}
              </select>
            )}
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
