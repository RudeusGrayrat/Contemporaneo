import type { AlphaTabApi } from "@coderline/alphatab";
import {
  compileScoreTimelines,
  practiceTimeline,
  type PreciseClockState,
  type TrackTimeline,
} from "../stage/scoreTimeline";

import { practicePrograms, type PracticeInstrument } from "../components/instrumentFamily";
import { normalizeMusicXmlForPlayback } from "./normalizeMusicXml";

export type SoundFontProfile = "studio" | "light";

const CUSTOM_SOUNDFONT_URL = process.env.NEXT_PUBLIC_ALPHATAB_SOUNDFONT_URL?.trim() || "";
const STUDIO_SOUNDFONT_URL = "/soundfont/FluidR3Mono_GM.sf3";
const LIGHT_SOUNDFONT_URL = "/soundfont/sonivox.sf3";
const soundFontProfileKey = "contemporaneo:soundfont-profile";

function resolveSoundFontUrl(profile: SoundFontProfile) {
  if (profile === "light") return LIGHT_SOUNDFONT_URL;
  return CUSTOM_SOUNDFONT_URL || STUDIO_SOUNDFONT_URL;
}

function resolveSoundFontLabel(profile: SoundFontProfile, url: string) {
  if (url.includes("FluidR3")) return "FluidR3Mono GM · Estudio";
  if (url.includes("sonivox")) return "Sonivox GM · Ligero";
  return profile === "light" ? "Banco GM ligero" : "Banco GM personalizado";
}

const defaultSoundFontProfile: SoundFontProfile = CUSTOM_SOUNDFONT_URL.includes("sonivox") ? "light" : "studio";
const defaultSoundFontUrl = resolveSoundFontUrl(defaultSoundFontProfile);
const defaultSoundFontLabel = resolveSoundFontLabel(defaultSoundFontProfile, defaultSoundFontUrl);

export type NotationMode = "score" | "tab" | "score-tab";
export type ListeningMode = "all" | "visible" | "custom";
export type ScoreLayoutMode = "page" | "continuous";
export type ScoreSection = {
  id: string;
  label: string;
  measure: number;
  tick: number;
};

export type PlayerTrack = {
  index: number;
  name: string;
  instrument: string;
  program: number;
  practiceInstrument?: PracticeInstrument | null;
  percussion?: boolean;
  tuning: number[];
  capo: number;
  range: [number, number] | null;
  visible: boolean;
  muted: boolean;
  solo: boolean;
  volume: number;
  supportsTablature: boolean;
};

export type ActiveVisualNote = {
  trackIndex: number;
  attack: number;
  writtenMidi: number;
  midi: number;
  labelEs: string;
  labelStd: string;
  guitarString: number | null; // 1 = 1ra cuerda aguda (Mi4), 6 = 6ta cuerda grave (Mi2)
  fret: number | null;
};

export type PlayerSnapshot = {
  phase: "idle" | "loading" | "ready" | "error";
  isPlayerReady: boolean;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  currentTick: number;
  endTick: number;
  playbackSpeed: number;
  tempo: number;
  zoom: number;
  masterVolume: number;
  transposeSemitones: number;
  notationMode: NotationMode;
  layoutMode: ScoreLayoutMode;
  listeningMode: ListeningMode;
  metronomeEnabled: boolean;
  metronomeVolume: number;
  countInEnabled: boolean;
  countInBeat: number;
  looping: boolean;
  loopRangeSelected: boolean;
  loopStartTick: number | null;
  loopEndTick: number | null;
  soundFontProgress: number;
  soundFontLabel: string;
  soundFontProfile: SoundFontProfile;
  partsWithoutTuning: number[];
  currentMeasure: number;
  credits: string[];
  beat: number;
  beatsPerBar: number;
  beatDenominator: number;
  sections: ScoreSection[];
  timelines: TrackTimeline[];
  activeNotes: ActiveVisualNote[];
  detectedChord: string | null;
  tracks: PlayerTrack[];
  error: string | null;
};

// AlphaTab may report tick 1 at time zero. During the lead-in the first
// attack is still upcoming, including when the transport is at rest.
export function guideTick(snapshot: PlayerSnapshot) {
  const atStart = snapshot.countInEnabled && !snapshot.isPlaying && snapshot.currentTick <= 1;
  return snapshot.countInBeat || atStart ? -1 : snapshot.currentTick;
}

type Listener = (snapshot: PlayerSnapshot) => void;

export const MAX_MASTER_VOLUME = 1.5;
const volumeKey = "contemporaneo:master-volume";

export const initialPlayerSnapshot: PlayerSnapshot = {
  phase: "idle",
  isPlayerReady: false,
  isPlaying: false,
  positionMs: 0,
  durationMs: 0,
  currentTick: 0,
  endTick: 0,
  playbackSpeed: 1,
  tempo: 120,
  zoom: 0.8,
  masterVolume: 1,
  transposeSemitones: 0,
  notationMode: "score",
  layoutMode: "page",
  listeningMode: "all",
  metronomeEnabled: false,
  metronomeVolume: 0.65,
  countInEnabled: true,
  countInBeat: 0,
  looping: false,
  loopRangeSelected: false,
  loopStartTick: null,
  loopEndTick: null,
  soundFontProgress: 0,
  soundFontLabel: defaultSoundFontLabel,
  soundFontProfile: defaultSoundFontProfile,
  partsWithoutTuning: [],
  currentMeasure: 1,
  credits: [],
  beat: 1,
  beatsPerBar: 4,
  beatDenominator: 4,
  sections: [],
  timelines: [],
  activeNotes: [],
  detectedChord: null,
  tracks: [],
  error: null,
};

const NOTE_NAMES_ES = ["Do", "Do#", "Re", "Re#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"];
const NOTE_NAMES_STD = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
function detectSimpleChord(midis: number[]): string | null {
  const uniquePitchClasses = Array.from(new Set(midis.map((m) => ((m % 12) + 12) % 12)));
  if (uniquePitchClasses.length !== 3) return null;
  const set = new Set(uniquePitchClasses);
  for (const root of uniquePitchClasses) {
    const hasMaj3 = set.has((root + 4) % 12);
    const hasMin3 = set.has((root + 3) % 12);
    const hasFifth = set.has((root + 7) % 12);
    if (hasMaj3 && hasFifth) {
      return `${NOTE_NAMES_ES[root]} Mayor (${NOTE_NAMES_STD[root]})`;
    }
    if (hasMin3 && hasFifth) {
      return `${NOTE_NAMES_ES[root]} menor (${NOTE_NAMES_STD[root]}m)`;
    }
  }
  return null;
}

export class AlphaTabPlayerController {
  private api: AlphaTabApi | null = null;
  private snapshot: PlayerSnapshot = initialPlayerSnapshot;
  private listeners = new Set<Listener>();
  private disposed = false;
  private startingAudio = false;
  private pendingAction: "pause" | "stop" | "restart" | null = null;
  private soloRestore: { tracks: Array<{ index: number; muted: boolean; solo: boolean }>; mode: ListeningMode } | null = null;
  private lastTrackVolumes = new Map<number, number>();
  private lastPositionEmitPerf = 0;
  private lastEventTick = 0;
  private originals: TrackTimeline[] = [];
  private restoring: { tick: number; resume: boolean } | null = null;
  private stopCounting?: () => void;
  private deferredChange?: () => void;
  private clockState: PreciseClockState = {
    tick: 0,
    positionMs: 0,
    durationMs: 0,
    endTick: 0,
    tempo: 120,
    playbackSpeed: 1,
    transposeSemitones: 0,
    isPlaying: false,
    perfTimestamp: 0,
    seekGeneration: 0,
  };

  getPreciseClock(): PreciseClockState {
    if (guideTick(this.snapshot) < 0 && !this.clockState.isPlaying) {
      return { ...this.clockState, tick: -1 };
    }
    return this.clockState;
  }

  private bumpClock(patch: Partial<PreciseClockState>, incrementSeek = false) {
    this.clockState = {
      ...this.clockState,
      ...patch,
      perfTimestamp: typeof performance !== "undefined" ? performance.now() : 0,
      seekGeneration: incrementSeek
        ? this.clockState.seekGeneration + 1
        : this.clockState.seekGeneration,
    };
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => this.listeners.delete(listener);
  }

  async mount(
    container: HTMLElement,
    scrollElement: HTMLElement,
    sourceUrl: string,
    presentation: { title: string; composer: string },
  ) {
    this.disposed = false;
    let masterVolume = initialPlayerSnapshot.masterVolume;
    try {
      const saved = window.sessionStorage.getItem(volumeKey);
      if (saved?.trim() && Number(saved) >= 0 && Number(saved) <= MAX_MASTER_VOLUME) {
        masterVolume = Number(saved);
      }
    } catch {
      // Storage may be disabled. Audio still works at its default level.
    }
    let countInEnabled = true;
    try { countInEnabled = sessionStorage.getItem("contemporaneo.countIn") !== "off"; } catch {}
    let soundFontProfile = defaultSoundFontProfile;
    try {
      const savedProfile = window.sessionStorage.getItem(soundFontProfileKey);
      if (savedProfile === "studio" || savedProfile === "light") soundFontProfile = savedProfile;
    } catch {}
    const activeSoundFontUrl = resolveSoundFontUrl(soundFontProfile);
    const activeSoundFontLabel = resolveSoundFontLabel(soundFontProfile, activeSoundFontUrl);
    let capoByPart: number[] = [];
    this.update({
      phase: "loading",
      error: null,
      masterVolume,
      countInEnabled,
      soundFontProfile,
      soundFontLabel: activeSoundFontLabel,
      soundFontProgress: 0,
      partsWithoutTuning: [],
    });

    try {
      const alphaTab = await import("@coderline/alphatab");
      if (this.disposed) return;

      const api = new alphaTab.AlphaTabApi(container, {
        core: {
          fontDirectory: "/font/",
          useWorkers: true,
        },
        // Render credits as wrapping HTML below the engraving, with independent line spacing.
        notation: { elements: new Map([[alphaTab.NotationElement.ScoreCopyright, false]]) },
        display: {
          layoutMode: alphaTab.LayoutMode.Page,
          staveProfile: alphaTab.StaveProfile.Default,
          scale: this.snapshot.zoom,
          barsPerRow: 3,
          padding: [20, 24, 24, 24],
        },
        player: {
          playerMode: alphaTab.PlayerMode.Disabled,
          soundFont: activeSoundFontUrl,
          bufferTimeInMilliseconds: 750,
          scrollElement,
          enableCursor: true,
          enableAnimatedBeatCursor: true,
          enableElementHighlighting: true,
          enableUserInteraction: true,
        },
      });

      this.api = api;
      // Both workers request the same chunk. Start audio after layout to avoid
      // concurrent cold cache writes in Edge while keeping engraving isolated.
      api.renderFinished.on(() => {
        if (this.disposed || api.settings.player.playerMode !== alphaTab.PlayerMode.Disabled) return;
        api.settings.player.playerMode = alphaTab.PlayerMode.EnabledSynthesizer;
        api.updateSettings();
        api.masterVolume = this.snapshot.masterVolume;
      });

      const allTracks = new Set<number>();
      let temposByBar: number[] = [];
      api.scoreLoaded.on((score) => {
        allTracks.clear();
        let currentTempo = score.tempo;
        temposByBar = score.masterBars.map((masterBar) => {
          if (masterBar.tempoAutomation) currentTempo = masterBar.tempoAutomation.value;
          return currentTempo;
        });
        const sections = score.masterBars.flatMap((masterBar, index): ScoreSection[] => {
          const marker = masterBar.section?.marker.trim() ?? "";
          const title = masterBar.section?.text.trim() ?? "";
          const label = marker && title
            ? `${marker} - ${title}`
            : marker || title;
          if (!label) return [];
          return [{
            id: `${index}-${label}`,
            label: label.replace(/^\[|\]$/g, ""),
            measure: index + 1,
            tick: masterBar.start,
          }];
        });
        const ranges = score.tracks.map((track, i): [number,number] | null => {
          allTracks.add(i);
          // Some MusicXML exports number the six tuning lines from the top.
          // Fix only reversed standard guitar tuning before alphaTab generates MIDI.
          for (const staff of track.staves) {
            if (track.playbackInfo.program >= 24 && track.playbackInfo.program <= 31 &&
                staff.tuning.join(",") === "40,45,50,55,59,64") {
              staff.tuning.reverse();
            }
          }
          let lo=Infinity, hi=-Infinity;
          for(const staff of track.staves) for(const bar of staff.bars) for(const voice of bar.voices)
            for(const beat of voice.beats) for(const note of beat.notes) {
              lo=Math.min(lo,note.realValue);
              hi=Math.max(hi,note.realValue);
            }
          return Number.isFinite(lo) ? [lo,hi] : null;
        });
        const {ScoreStyle, ScoreSubElement} = alphaTab.model;
        const credits = [ScoreSubElement.Copyright, ScoreSubElement.CopyrightSecondLine].map(key => {
          const style=score.style?.headerAndFooter.get(key) ?? ScoreStyle.defaultHeaderAndFooter.get(key);
          return style?.isVisible === false ? "" : style?.buildText(score).trim() || "";
        });
        score.title = presentation.title;
        score.music = presentation.composer;
        const tracks: PlayerTrack[] = score.tracks.map((track, index) => {
          const parsedCapo = track.staves[0]?.capo || capoByPart[index] || 0;
          const capo = Math.max(0, Math.min(12, Math.round(parsedCapo)));
          return {
            index,
            name: track.name?.replace(/\s+/g," ").trim() || "Parte " + (index + 1),
            program: track.playbackInfo.program,
            percussion: track.staves.some(staff => staff.isPercussion),
            range: ranges[index],
            tuning: [...(track.staves[0]?.tuning ?? [])].sort((a,b)=>b-a),
            capo,
            instrument: this.resolveInstrumentFamily(track.playbackInfo.program),
            visible: true,
            muted: false,
            solo: false,
            volume: track.playbackInfo.volume / 16,
            supportsTablature: track.staves.some((staff) => staff.isStringed),
          };
        });
        const timelines = compileScoreTimelines(score, tracks, temposByBar);
        this.originals = timelines;
        this.lastEventTick = 0;
        this.bumpClock(
          {
            tick: 0,
            positionMs: 0,
            tempo: score.tempo,
            isPlaying: false,
          },
          true,
        );
        this.update({
          phase: "ready",
          tempo: score.tempo,
          sections,
          timelines,
          credits: credits[0] ? credits.filter(Boolean) : [],
          tracks,
        });

        queueMicrotask(() => {
          if (!this.disposed) this.applyNotationAndRender();
        });
      });

      // The playback clock covers all parts, even when the professional score only renders one.
      let previousStart = -1;
      let previousTranspose = NaN;
      const syncGuide = (tick: number): Partial<PlayerSnapshot> => {
        const lookup = api.tickCache?.findBeat(allTracks, tick);
        if (!lookup) {
          previousStart = -1;
          return {activeNotes: [], detectedChord: null};
        }
        const bar = lookup.masterBar.masterBar;
        const beatsPerBar = bar.timeSignatureNumerator;
        const beat = Math.max(1, Math.min(beatsPerBar, 1 + Math.floor((tick - lookup.masterBar.start) * bar.timeSignatureDenominator / 3840)));
        const pulse = {
          currentMeasure: bar.index + 1,
          beat,
          beatsPerBar,
          beatDenominator: bar.timeSignatureDenominator,
          tempo: temposByBar[bar.index] ?? api.score?.tempo ?? 120,
        };
        const transpose = this.snapshot.transposeSemitones;
        if (lookup.start === previousStart && transpose === previousTranspose) return pulse;
        previousStart = lookup.start;
        previousTranspose = transpose;
        const activeNotes: ActiveVisualNote[] = [];
        for (const item of lookup.beatLookup.highlightedBeats) {
          const staff = item.beat.voice.bar.staff;
          const trackIndex = staff.track.index;
          for (const note of item.beat.notes) {
            if (note.isPercussion) continue;
            const midi = note.realValue + transpose;
            if (!Number.isInteger(midi) || midi < 0 || midi > 127) continue;
            const replacement = this.snapshot.tracks[trackIndex]?.practiceInstrument;
            const writtenMidi = replacement ? midi + (replacement === "clarinet" ? 2 : 0) : note.displayValueWithoutBend + transpose;
            const octave = Math.floor(midi / 12) - 1;
            const strings = this.snapshot.tracks[trackIndex]?.tuning;
            const row = note.isStringed && !transpose ? strings?.indexOf(note.realValue - note.fret) ?? -1 : -1;
            activeNotes.push({
              trackIndex, attack: item.beat.id, midi, writtenMidi,
              labelEs: NOTE_NAMES_ES[midi%12] + octave,
              labelStd: NOTE_NAMES_STD[midi%12] + octave,
              guitarString: row >= 0 ? row + 1 : null,
              fret: row >= 0 ? note.fret : null,
            });
          }
        }
        return {...pulse, activeNotes, detectedChord: detectSimpleChord(activeNotes.map(n=>n.midi))};
      };
      // Change only generated MIDI events. Rebuilding restores all original
      // instrument changes and leaves the score and downloaded parts untouched.
      api.midiLoad.on(file => {
        for (const event of file.events) {
          if (!(event instanceof alphaTab.midi.ProgramChangeEvent)) continue;
          const kind = this.snapshot.tracks[event.track]?.practiceInstrument;
          if (kind) event.program = practicePrograms[kind];
        }
      });
      api.midiLoaded.on(event => {
        this.bumpClock({ durationMs: event.endTime, endTick: event.endTick });
        this.update({ durationMs: event.endTime, endTick: event.endTick });
      });
      api.playerReady.on(() => {
        const saved = this.restoring;
        if (saved) {
          // AlphaTab resets volume on ready and seeks to zero after MIDI load.
          queueMicrotask(() => {
            if (this.disposed) return;
            this.restoring = null;
            previousStart = -1;
            const score = api.score!;
            for (const t of this.snapshot.tracks) {
              const part = score.tracks[t.index];
              api.changeTrackVolume([part], t.volume);
              api.changeTrackMute([part], t.muted);
              api.changeTrackSolo([part], t.solo);
            }
            api.changeTrackTranspositionPitch(score.tracks, this.snapshot.transposeSemitones);
            this.seekToTick(saved.tick);
            this.update({ isPlayerReady: true, ...syncGuide(saved.tick) });
            if (saved.resume) this.playPause(false);
          });
          return;
        }
        this.bumpClock({ tick: api.tickPosition, tempo: this.snapshot.tempo });
        this.update({isPlayerReady:true, soundFontProgress:1, ...syncGuide(api.tickPosition)});
      });
      api.playerStateChanged.on(event => {
        const isPlaying = event.state === 1;
        this.bumpClock({ isPlaying: isPlaying && !this.snapshot.countInBeat });
        this.update({ isPlaying });
      });
      api.playerPositionChanged.on((event) => {
        if (this.restoring) return;
        if (this.snapshot.countInBeat) {
          if (event.isSeek) return;
          this.stopCounting?.();
          this.stopCounting = undefined;
          this.bumpClock({ isPlaying: true }, true);
          this.update({ countInBeat: 0 });
        }
        const jumpedBack = event.currentTick + 120 < this.lastEventTick;
        this.lastEventTick = event.currentTick;
        const guidePatch = syncGuide(event.currentTick);
        this.bumpClock(
          {
            tick: event.currentTick,
            positionMs: event.currentTime,
            durationMs: event.endTime,
            endTick: event.endTick,
            tempo: guidePatch.tempo ?? this.clockState.tempo,
          },
          jumpedBack || event.isSeek,
        );
        const nowPerf = typeof performance !== "undefined" ? performance.now() : 0;
        const measureChanged =
          guidePatch.currentMeasure !== undefined &&
          guidePatch.currentMeasure !== this.snapshot.currentMeasure;
        const beatChanged =
          guidePatch.beat !== undefined && guidePatch.beat !== this.snapshot.beat;
        const notesChanged = guidePatch.activeNotes !== undefined;
        const intervalElapsed = nowPerf - this.lastPositionEmitPerf >= 120;

        if (measureChanged || beatChanged || notesChanged || event.isSeek || jumpedBack || intervalElapsed) {
          this.lastPositionEmitPerf = nowPerf;
          this.update({
            ...guidePatch,
            positionMs: event.currentTime,
            durationMs: event.endTime,
            currentTick: event.currentTick,
            endTick: event.endTick,
          });
        }
      });
      api.playbackRangeChanged.on((event) => {
        const range = event.playbackRange;
        this.update({
          loopRangeSelected: Boolean(range),
          loopStartTick: range ? range.startTick : null,
          loopEndTick: range ? range.endTick : null,
        });
      });
      api.soundFontLoad.on((event) => {
        const total = Math.max(event.total, 1);
        this.update({ soundFontProgress: Math.min(event.loaded / total, 0.99) });
      });
      api.error.on((error) => this.fail(error.message));

      const response = await fetch(sourceUrl, { cache: "no-store" });
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { message?: string; error?: string } | null;
        throw new Error(payload?.message || payload?.error || "No se pudo cargar la partitura.");
      }

      const originalScoreData = new Uint8Array(await response.arrayBuffer());
      if (this.disposed) return;
      const normalized = normalizeMusicXmlForPlayback(originalScoreData);
      capoByPart = normalized.capoByPart;
      this.update({ partsWithoutTuning: normalized.partsWithoutTuning });
      if (!api.load(normalized.bytes)) {
        throw new Error("El archivo musical no tiene un formato compatible.");
      }
    } catch (error) {
      this.fail(error instanceof Error ? error.message : "No se pudo iniciar el reproductor.");
    }
  }

  setInstrument(index: number, kind: PracticeInstrument | null) {
    const track = this.snapshot.tracks[index];
    if (!this.api?.score || !track || track.percussion || !this.snapshot.isPlayerReady ||
        (kind !== null && !Object.hasOwn(practicePrograms, kind)) || (track.practiceInstrument ?? null) === kind) return;
    if (this.startingAudio) {
      this.deferredChange = () => this.setInstrument(index, kind);
      return;
    }
    const keepsCapo = kind === "guitar" || kind === "electricGuitar" || (kind === null && (track.program >= 24 && track.program <= 31));
    const updated = { ...track, practiceInstrument: kind, capo: keepsCapo ? track.capo : 0 };
    const timelines = [...this.snapshot.timelines];
    timelines[index] = practiceTimeline(this.originals[index], updated, this.snapshot.transposeSemitones);
    this.update({ tracks: this.snapshot.tracks.map(t => t.index === index ? updated : t), timelines });
    this.reloadAt(this.clockState.tick, this.snapshot.isPlaying);
  }

  setTrackCapo(index: number, capo: number) {
    const track = this.snapshot.tracks[index];
    if (!track || track.percussion) return;
    const nextCapo = Math.max(0, Math.min(12, Math.round(capo)));
    if (track.capo === nextCapo) return;
    const updated = { ...track, capo: nextCapo };
    const original = this.originals[index];
    const timelines = [...this.snapshot.timelines];
    if (original) {
      timelines[index] = practiceTimeline(original, updated, this.snapshot.transposeSemitones);
    }
    this.update({
      tracks: this.snapshot.tracks.map((t) => (t.index === index ? updated : t)),
      timelines,
    });
  }

  private reloadAt(tick: number, resume: boolean) {
    if (!this.api || this.restoring) return;
    this.restoring = { tick: tick <= 1 ? 0 : tick, resume };
    this.stopCounting?.();
    this.stopCounting = undefined;
    this.api.pause();
    this.bumpClock({ isPlaying: false }, true);
    this.update({ isPlayerReady: false, isPlaying: false, countInBeat: 0 });
    this.api.loadMidiForScore();
  }

  playPause(allowCountIn = true) {
    if (!this.api || !this.snapshot.isPlayerReady) return;
    if (this.startingAudio) {
      this.pendingAction = this.pendingAction === "pause" ? null : "pause";
      return;
    }
    if (this.snapshot.countInBeat) {
      this.reloadAt(0, false);
      return;
    }
    if (this.snapshot.isPlaying) {
      this.api.pause();
      return;
    }
    const output = this.api.player?.output;
    if (!output) return;
    const count = allowCountIn && this.snapshot.countInEnabled && this.clockState.tick <= 1;
    this.api.countInVolume = count ? 0.65 : 0;
    if (count) {
      let countSamples = 0;
      this.update({ countInBeat: 1 });
      this.bumpClock({ tick: -1, isPlaying: false }, true);
      this.stopCounting = output.samplesPlayed.on(samples => {
        countSamples += samples;
        const { tempo, playbackSpeed, beatDenominator, beatsPerBar } = this.snapshot;
        const beats = countSamples / output.sampleRate * tempo * playbackSpeed * beatDenominator / 240;
        const countInBeat = Math.min(beatsPerBar, 1 + Math.floor(beats));
        if (countInBeat !== this.snapshot.countInBeat) this.update({ countInBeat });
      });
    }
    // The AudioWorklet loads asynchronously. Stopping its source before
    // start() throws in Web Audio, so honor early clicks on the first buffer.
    this.startingAudio = true;
    const unsubscribe = output.samplesPlayed.on(() => {
      unsubscribe();
      this.startingAudio = false;
      const action = this.pendingAction;
      this.pendingAction = null;
      if (this.disposed) return;
      if (action === "pause") {
        if (this.snapshot.countInBeat) this.reloadAt(0, false);
        else this.api?.pause();
      } else if (action === "stop") this.stop();
      else if (action === "restart") this.restart();
      const change = this.deferredChange;
      this.deferredChange = undefined;
      change?.();
    });
    if (!this.api.play()) {
      unsubscribe();
      this.stopCounting?.();
      this.stopCounting = undefined;
      this.startingAudio = false;
      this.update({ countInBeat: 0 });
      this.bumpClock({ tick: this.snapshot.currentTick }, true);
    }
  }

  stop() {
    if (this.startingAudio) {
      this.pendingAction = "stop";
      return;
    }
    if (this.snapshot.countInBeat) return this.reloadAt(0, false);
    this.api?.stop();
  }

  restart() {
    if (!this.api) return;
    if (this.startingAudio) {
      this.pendingAction = "restart";
      return;
    }
    if (this.snapshot.countInBeat) return this.reloadAt(0, false);
    this.api.stop();
    this.api.timePosition = 0;
    this.lastEventTick = 0;
    this.bumpClock({ tick: 0, positionMs: 0, isPlaying: false }, true);
    this.lastPositionEmitPerf = typeof performance !== "undefined" ? performance.now() : 0;
    this.update({ currentTick: 0, positionMs: 0, currentMeasure: 1, beat: 1 });
  }

  seek(positionMs: number) {
    if (!this.api || !Number.isFinite(positionMs)) return;
    const clamped = Math.max(0, Math.min(positionMs, this.snapshot.durationMs));
    if (this.snapshot.countInBeat) return this.reloadAt(clamped / Math.max(1, this.snapshot.durationMs) * this.snapshot.endTick, true);
    this.api.timePosition = clamped;
    const approxTick =
      this.snapshot.durationMs > 0
        ? (clamped / this.snapshot.durationMs) * this.snapshot.endTick
        : 0;
    this.lastEventTick = approxTick;
    this.bumpClock({ tick: approxTick, positionMs: clamped }, true);
    this.lastPositionEmitPerf = typeof performance !== "undefined" ? performance.now() : 0;
    this.update({ positionMs: clamped, currentTick: Math.round(approxTick) });
  }

  seekToTick(tick: number) {
    if (!this.api || !Number.isFinite(tick)) return;
    const clamped = Math.max(0, Math.min(Math.round(tick), this.snapshot.endTick));
    if (this.snapshot.countInBeat) return this.reloadAt(clamped, true);
    this.api.tickPosition = clamped;
    this.lastEventTick = clamped;
    this.bumpClock({ tick: clamped }, true);
    this.lastPositionEmitPerf = typeof performance !== "undefined" ? performance.now() : 0;
    this.update({ currentTick: clamped });
  }

  setPlaybackSpeed(speed: number) {
    if (!this.api) return;
    const nextSpeed = Math.max(0.5, Math.min(speed, 1.5));
    this.api.playbackSpeed = nextSpeed;
    this.bumpClock({ playbackSpeed: nextSpeed });
    this.update({ playbackSpeed: nextSpeed });
  }

  toggleLooping() {
    if (!this.api) return;
    const looping = !this.snapshot.looping;
    this.api.isLooping = looping;
    this.update({ looping });
  }

  applyLoopRange(startTick: number, endTick: number) {
    if (!this.api || endTick <= startTick) return;
    this.api.playbackRange = { startTick, endTick };
    this.api.isLooping = true;
    this.api.tickPosition = startTick;
    this.lastEventTick = startTick;
    this.bumpClock({ tick: startTick }, true);
    this.update({
      looping: true,
      loopRangeSelected: true,
      loopStartTick: startTick,
      loopEndTick: endTick,
      currentTick: startTick,
    });
  }

  clearLoopRange() {
    if (!this.api) return;
    this.api.playbackRange = null;
    this.update({
      loopRangeSelected: false,
      loopStartTick: null,
      loopEndTick: null,
    });
  }

  toggleMetronome() {
    if (!this.api) return;
    const enabled = !this.snapshot.metronomeEnabled;
    const volume = enabled ? (this.snapshot.metronomeVolume || 0.65) : 0;
    this.api.metronomeVolume = volume;
    this.update({ metronomeEnabled: enabled, metronomeVolume: volume || this.snapshot.metronomeVolume });
  }

  setMetronomeVolume(volume: number) {
    if (!this.api || !Number.isFinite(volume)) return;
    const nextVolume = Math.max(0, Math.min(volume, 3));
    this.api.metronomeVolume = nextVolume;
    this.update({ metronomeEnabled: nextVolume > 0, metronomeVolume: nextVolume || this.snapshot.metronomeVolume });
  }

  toggleCountIn() {
    if (!this.api) return;
    const enabled = !this.snapshot.countInEnabled;
    try { sessionStorage.setItem("contemporaneo.countIn", enabled ? "on" : "off"); } catch {}
    this.update({ countInEnabled: enabled });
  }

  setZoom(zoom: number) {
    if (!this.api) return;
    const nextZoom = Math.max(0.55, Math.min(zoom, 1.3));
    this.api.settings.display.scale = nextZoom;
    this.api.updateSettings();
    this.api.render();
    this.update({ zoom: nextZoom });
  }

  async setLayoutMode(mode: ScoreLayoutMode) {
    const api = this.api;
    if (!api) return;
    const alphaTab = await import("@coderline/alphatab");
    if (this.api !== api) return;
    api.settings.display.layoutMode = mode === "continuous"
      ? alphaTab.LayoutMode.Horizontal
      : alphaTab.LayoutMode.Page;
    api.updateSettings();
    api.render();
    this.update({ layoutMode: mode });
  }

  setSoundFontProfile(profile: SoundFontProfile) {
    if (this.snapshot.soundFontProfile === profile) return;
    const url = resolveSoundFontUrl(profile);
    const label = resolveSoundFontLabel(profile, url);
    try {
      window.sessionStorage.setItem(soundFontProfileKey, profile);
    } catch {}
    if (!this.api) {
      this.update({ soundFontProfile: profile, soundFontLabel: label });
      return;
    }
    const wasPlaying = this.snapshot.isPlaying;
    if (wasPlaying) this.api.pause();
    this.bumpClock({ isPlaying: false }, true);
    this.update({
      soundFontProfile: profile,
      soundFontLabel: label,
      soundFontProgress: 0,
      isPlaying: false,
    });
    this.api.settings.player.soundFont = url;
    this.api.loadSoundFont(url, false);
  }

  setMasterVolume(volume: number) {
    if (!Number.isFinite(volume)) return;
    const nextVolume = Math.max(0, Math.min(volume, MAX_MASTER_VOLUME));
    if (this.api) this.api.masterVolume = nextVolume;
    this.update({ masterVolume: nextVolume });
    try {
      window.sessionStorage.setItem(volumeKey, String(nextVolume));
    } catch {
      // Changing the live mix does not require browser storage.
    }
  }

  setTrackVolume(index: number, volume: number) {
    const api = this.api;
    const track = api?.score?.tracks[index];
    if (!api || !track) return;

    const nextVolume = Math.max(0, Math.min(volume, 1.5));
    if (nextVolume > 0) this.lastTrackVolumes.set(index, nextVolume);
    api.changeTrackVolume([track], nextVolume);
    this.update({
      tracks: this.snapshot.tracks.map((item) =>
        item.index === index ? { ...item, volume: nextVolume } : item,
      ),
    });
  }

  setTrackVisible(index: number, visible: boolean) {
    const nextTracks = this.snapshot.tracks.map((track) =>
      track.index === index ? { ...track, visible } : track,
    );
    if (!nextTracks.some((track) => track.visible)) return;
    this.update({ tracks: nextTracks });
    this.renderVisibleTracks();
    this.syncVisibleListeningMode();
  }

  showOnlyTrack(index: number) {
    this.showTracks([index]);
  }

  showAllTracks() {
    this.showTracks(this.snapshot.tracks.map(track => track.index));
  }

  showTracks(indices: number[]) {
    const tracks = this.snapshot.tracks.map(track => ({
      ...track, visible: indices.includes(track.index),
    }));
    if (!tracks.some(track => track.visible)) return;
    this.update({ tracks });
    this.renderVisibleTracks();
    this.syncVisibleListeningMode();
  }

  setListeningMode(mode: ListeningMode) {
    const api = this.api;
    const score = api?.score;
    if (!api || !score) return;
    this.soloRestore = null;
    if (mode === "custom") {
      this.update({ listeningMode: mode });
      return;
    }

    api.changeTrackMute(score.tracks, false);
    api.changeTrackSolo(score.tracks, false);
    const visibleIndexes = new Set(
      this.snapshot.tracks.filter((track) => track.visible).map((track) => track.index),
    );
    if (mode === "visible") {
      const visibleTracks = score.tracks.filter((_, index) => visibleIndexes.has(index));
      api.changeTrackSolo(visibleTracks, true);
    }

    this.update({
      listeningMode: mode,
      tracks: this.snapshot.tracks.map((track) => ({
        ...track,
        muted: false,
        solo: mode === "visible" && track.visible,
      })),
    });
  }
  setNotationMode(mode: NotationMode) {
    if (!this.api) return;
    this.update({ notationMode: mode });
    this.applyNotationAndRender();
  }

  setTranspose(semitones: number) {
    const api = this.api;
    if (!api?.score) return;
    const nextValue = Math.max(-12, Math.min(Math.round(semitones), 12));
    api.changeTrackTranspositionPitch(api.score.tracks, nextValue);
    this.bumpClock({ transposeSemitones: nextValue });
    const timelines = this.originals.map((source, i) => practiceTimeline(source, this.snapshot.tracks[i], nextValue));
    this.update({ transposeSemitones: nextValue, timelines });
  }

  toggleTrackMute(index: number) {
    const api = this.api;
    const track = api?.score?.tracks[index];
    if (!api || !track) return;

    const current = this.snapshot.tracks.find((item) => item.index === index);
    if (!current) return;
    if (current.volume === 0) {
      this.setTrackVolume(index, this.lastTrackVolumes.get(index) ?? 1);
      if (!current.muted) return;
    }
    const muted = !current?.muted;
    api.changeTrackMute([track], muted);
    if (this.soloRestore) {
      this.soloRestore.tracks = this.soloRestore.tracks.map((item) => item.index === index ? { ...item, muted } : item);
    }
    this.update({
      listeningMode: "custom",
      tracks: this.snapshot.tracks.map((item) =>
        item.index === index ? { ...item, muted } : item,
      ),
    });
  }

  toggleTrackSolo(index: number) {
    const api = this.api;
    const track = api?.score?.tracks[index];
    if (!api || !track) return;

    const current = this.snapshot.tracks.find((item) => item.index === index);
    if (!current) return;

    if (this.soloRestore && current.solo) {
      const previous = this.soloRestore;
      this.soloRestore = null;
      for (const item of previous.tracks) {
        const scoreTrack = api.score?.tracks[item.index];
        if (!scoreTrack) continue;
        api.changeTrackMute([scoreTrack], item.muted);
        api.changeTrackSolo([scoreTrack], item.solo);
      }
      this.update({
        listeningMode: previous.mode,
        tracks: this.snapshot.tracks.map((item) => {
          const saved = previous.tracks.find((value) => value.index === item.index);
          return saved ? { ...item, muted: saved.muted, solo: saved.solo } : item;
        }),
      });
      return;
    }

    if (!this.soloRestore) {
      this.soloRestore = {
        tracks: this.snapshot.tracks.map(({ index: trackIndex, muted, solo }) => ({ index: trackIndex, muted, solo })),
        mode: this.snapshot.listeningMode,
      };
    }
    api.changeTrackSolo(api.score!.tracks, false);
    api.changeTrackMute([track], false);
    api.changeTrackSolo([track], true);
    this.update({
      listeningMode: "custom",
      tracks: this.snapshot.tracks.map((item) => ({ ...item, solo: item.index === index, muted: item.index === index ? false : item.muted })),
    });
  }

  destroy() {
    this.disposed = true;
    this.api?.stop();
    this.stopCounting?.();
    this.api?.destroy();
    this.api = null;
    this.listeners.clear();
  }

  private applyNotationAndRender() {
    const score = this.api?.score;
    if (!score) return;

    score.tracks.forEach((track) => {
      track.staves.forEach((staff) => {
        const canShowTab = staff.isStringed;
        staff.showStandardNotation = this.snapshot.notationMode !== "tab" || !canShowTab;
        staff.showTablature = canShowTab && this.snapshot.notationMode !== "score";
      });
    });
    this.renderVisibleTracks();
  }

  private syncVisibleListeningMode() {
    if (this.snapshot.listeningMode === "visible") this.setListeningMode("visible");
  }

  private renderVisibleTracks() {
    const api = this.api;
    const score = api?.score;
    if (!api || !score) return;

    const visibleIndexes = new Set(
      this.snapshot.tracks.filter((track) => track.visible).map((track) => track.index),
    );
    const visibleTracks = score.tracks.filter((_, index) => visibleIndexes.has(index));
    if (visibleTracks.length) api.renderTracks(visibleTracks);
  }

  private resolveInstrumentFamily(program: number) {
    if (program <= 3) return "Piano de cola";
    if (program <= 5) return "Piano eléctrico";
    if (program <= 15) return "Teclados";
    if (program <= 23) return "Órgano";
    if (program <= 25) return "Guitarra acústica";
    if (program <= 31) return "Guitarra eléctrica";
    if (program === 32) return "Contrabajo";
    if (program <= 39) return "Bajo eléctrico";
    if (program <= 42) return "Cuerdas";
    if (program === 43) return "Contrabajo";
    if (program <= 47) return "Cuerdas";
    if (program <= 55) return "Ensamble";
    if (program <= 63) return "Metales";
    if (program <= 71) return "Vientos";
    if (program <= 79) return "Flautas";
    if (program <= 95) return "Sintetizador";
    return "Instrumento MIDI";
  }

  private fail(message: string) {
    if (this.disposed) return;
    this.stopCounting?.();
    this.bumpClock({ isPlaying: false }, true);
    this.update({ phase: "error", isPlaying: false, countInBeat: 0, error: message });
  }

  private update(patch: Partial<PlayerSnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch };
    this.listeners.forEach((listener) => listener(this.snapshot));
  }
}
