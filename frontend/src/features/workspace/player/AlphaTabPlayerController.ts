import type { AlphaTabApi } from "@coderline/alphatab";

const soundFontUrl =
  process.env.NEXT_PUBLIC_ALPHATAB_SOUNDFONT_URL?.trim() ||
  "/soundfont/FluidR3Mono_GM.sf3";
const soundFontLabel = soundFontUrl.includes("FluidR3Mono")
  ? "FluidR3Mono GM"
  : "Banco GM personalizado";

export type NotationMode = "score" | "tab" | "score-tab";
export type ListeningMode = "all" | "visible" | "custom";

export type PlayerTrack = {
  index: number;
  name: string;
  instrument: string;
  visible: boolean;
  muted: boolean;
  solo: boolean;
  volume: number;
  supportsTablature: boolean;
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
  zoom: number;
  masterVolume: number;
  transposeSemitones: number;
  notationMode: NotationMode;
  listeningMode: ListeningMode;
  metronomeEnabled: boolean;
  countInEnabled: boolean;
  looping: boolean;
  loopRangeSelected: boolean;
  soundFontProgress: number;
  soundFontLabel: string;
  tracks: PlayerTrack[];
  error: string | null;
};

type Listener = (snapshot: PlayerSnapshot) => void;

export const initialPlayerSnapshot: PlayerSnapshot = {
  phase: "idle",
  isPlayerReady: false,
  isPlaying: false,
  positionMs: 0,
  durationMs: 0,
  currentTick: 0,
  endTick: 0,
  playbackSpeed: 1,
  zoom: 0.9,
  masterVolume: 0.8,
  transposeSemitones: 0,
  notationMode: "score-tab",
  listeningMode: "all",
  metronomeEnabled: false,
  countInEnabled: false,
  looping: false,
  loopRangeSelected: false,
  soundFontProgress: 0,
  soundFontLabel,
  tracks: [],
  error: null,
};

export class AlphaTabPlayerController {
  private api: AlphaTabApi | null = null;
  private snapshot: PlayerSnapshot = initialPlayerSnapshot;
  private listeners = new Set<Listener>();
  private disposed = false;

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
    this.update({ phase: "loading", error: null });

    try {
      const alphaTab = await import("@coderline/alphatab");
      if (this.disposed) return;

      const api = new alphaTab.AlphaTabApi(container, {
        core: {
          fontDirectory: "/font/",
          useWorkers: true,
        },
        display: {
          layoutMode: alphaTab.LayoutMode.Page,
          staveProfile: alphaTab.StaveProfile.Default,
          scale: this.snapshot.zoom,
          padding: [34, 30, 44, 30],
        },
        player: {
          playerMode: alphaTab.PlayerMode.EnabledSynthesizer,
          soundFont: soundFontUrl,
          bufferTimeInMilliseconds: 750,
          scrollElement,
          enableCursor: true,
          enableAnimatedBeatCursor: true,
          enableElementHighlighting: true,
          enableUserInteraction: true,
        },
      });

      this.api = api;
      api.masterVolume = this.snapshot.masterVolume;

      api.scoreLoaded.on((score) => {
        score.title = presentation.title;
        score.music = presentation.composer;
        this.update({
          phase: "ready",
          tracks: score.tracks.map((track, index) => ({
            index,
            name: track.name || "Parte " + (index + 1),
            instrument: this.resolveInstrumentFamily(track.playbackInfo.program),
            visible: true,
            muted: false,
            solo: false,
            volume: 1,
            supportsTablature: track.staves.some((staff) => staff.isStringed),
          })),
        });

        queueMicrotask(() => {
          if (!this.disposed) this.applyNotationAndRender();
        });
      });

      api.playerReady.on(() => this.update({ isPlayerReady: true, soundFontProgress: 1 }));
      api.playerStateChanged.on((event) => this.update({ isPlaying: event.state === 1 }));
      api.playerPositionChanged.on((event) => {
        this.update({
          positionMs: event.currentTime,
          durationMs: event.endTime,
          currentTick: event.currentTick,
          endTick: event.endTick,
        });
      });
      api.playbackRangeChanged.on((event) => {
        this.update({ loopRangeSelected: Boolean(event.playbackRange) });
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

      const scoreData = new Uint8Array(await response.arrayBuffer());
      if (this.disposed) return;
      if (!api.load(scoreData)) {
        throw new Error("El archivo musical no tiene un formato compatible.");
      }
    } catch (error) {
      this.fail(error instanceof Error ? error.message : "No se pudo iniciar el reproductor.");
    }
  }

  playPause() {
    if (!this.api || !this.snapshot.isPlayerReady) return;
    this.api.playPause();
  }

  stop() {
    this.api?.stop();
  }

  restart() {
    if (!this.api) return;
    this.api.stop();
    this.api.timePosition = 0;
  }

  seek(positionMs: number) {
    if (!this.api || !Number.isFinite(positionMs)) return;
    this.api.timePosition = Math.max(0, Math.min(positionMs, this.snapshot.durationMs));
  }

  setPlaybackSpeed(speed: number) {
    if (!this.api) return;
    const nextSpeed = Math.max(0.5, Math.min(speed, 1.5));
    this.api.playbackSpeed = nextSpeed;
    this.update({ playbackSpeed: nextSpeed });
  }

  toggleLooping() {
    if (!this.api) return;
    const looping = !this.snapshot.looping;
    this.api.isLooping = looping;
    this.update({ looping });
  }

  toggleMetronome() {
    if (!this.api) return;
    const enabled = !this.snapshot.metronomeEnabled;
    this.api.metronomeVolume = enabled ? 0.65 : 0;
    this.update({ metronomeEnabled: enabled });
  }

  toggleCountIn() {
    if (!this.api) return;
    const enabled = !this.snapshot.countInEnabled;
    this.api.countInVolume = enabled ? 0.65 : 0;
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

  setMasterVolume(volume: number) {
    if (!this.api) return;
    const nextVolume = Math.max(0, Math.min(volume, 1.5));
    this.api.masterVolume = nextVolume;
    this.update({ masterVolume: nextVolume });
  }

  setTrackVolume(index: number, volume: number) {
    const api = this.api;
    const track = api?.score?.tracks[index];
    if (!api || !track) return;

    const nextVolume = Math.max(0, Math.min(volume, 1.5));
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
    this.update({
      tracks: this.snapshot.tracks.map((track) => ({
        ...track,
        visible: track.index === index,
      })),
    });
    this.renderVisibleTracks();
    this.syncVisibleListeningMode();
  }

  showAllTracks() {
    this.update({
      tracks: this.snapshot.tracks.map((track) => ({ ...track, visible: true })),
    });
    this.renderVisibleTracks();
    this.syncVisibleListeningMode();
  }

  setListeningMode(mode: ListeningMode) {
    const api = this.api;
    const score = api?.score;
    if (!api || !score) return;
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
    this.update({ transposeSemitones: nextValue });
  }

  toggleTrackMute(index: number) {
    const api = this.api;
    const track = api?.score?.tracks[index];
    if (!api || !track) return;

    const current = this.snapshot.tracks.find((item) => item.index === index);
    const muted = !current?.muted;
    api.changeTrackMute([track], muted);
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
    const solo = !current?.solo;
    api.changeTrackSolo([track], solo);
    this.update({
      listeningMode: "custom",
      tracks: this.snapshot.tracks.map((item) =>
        item.index === index ? { ...item, solo } : item,
      ),
    });
  }

  destroy() {
    this.disposed = true;
    this.api?.stop();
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
    if (program <= 7) return "Piano";
    if (program <= 15) return "Teclados";
    if (program <= 23) return "Organo";
    if (program <= 31) return "Guitarra";
    if (program <= 39) return "Bajo";
    if (program <= 47) return "Cuerdas";
    if (program <= 55) return "Ensamble";
    if (program <= 63) return "Metales";
    if (program <= 71) return "Vientos";
    if (program <= 79) return "Flautas";
    if (program <= 87) return "Sintetizador";
    return "Instrumento MIDI";
  }

  private fail(message: string) {
    if (this.disposed) return;
    this.update({ phase: "error", isPlaying: false, error: message });
  }

  private update(patch: Partial<PlayerSnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch };
    this.listeners.forEach((listener) => listener(this.snapshot));
  }
}