import type { PreciseClockState } from "./scoreTimeline";

export type VisualClockFrame = {
  tick: number;
  dtMs: number;
  dirty: boolean;
};

/**
 * Reloj visual de 60-120 FPS desacoplado de los re-renders de React.
 * Avanza en ticks musicales (invariantes a playbackSpeed) y se suaviza
 * exponencialmente contra el reloj real de AlphaTab para eliminar tirones.
 */
export function createVisualClock() {
  let visualTick = 0;
  let lastFramePerf = 0;
  let lastSeekGen = -1;
  let lastPausedTick = -1;
  let lastTranspose = NaN;
  let initialized = false;

  return {
    reset() {
      initialized = false;
      lastFramePerf = 0;
      lastSeekGen = -1;
      lastPausedTick = -1;
      lastTranspose = NaN;
    },

    step(clock: PreciseClockState, framePerf: number): VisualClockFrame {
      const rawDt = lastFramePerf > 0 ? framePerf - lastFramePerf : 16.67;
      const dtMs = Math.max(0, Math.min(64, rawDt));
      lastFramePerf = framePerf;

      const seekChanged = clock.seekGeneration !== lastSeekGen;
      const transposeChanged = clock.transposeSemitones !== lastTranspose;

      if (!initialized || seekChanged) {
        visualTick = clock.tick;
        lastSeekGen = clock.seekGeneration;
        lastPausedTick = clock.tick;
        lastTranspose = clock.transposeSemitones;
        initialized = true;
        return { tick: visualTick, dtMs, dirty: true };
      }

      if (!clock.isPlaying) {
        const tickChanged = clock.tick !== lastPausedTick;
        visualTick = clock.tick;
        lastPausedTick = clock.tick;
        lastTranspose = clock.transposeSemitones;
        return {
          tick: visualTick,
          dtMs,
          dirty: tickChanged || transposeChanged,
        };
      }

      const tempo = Math.max(20, clock.tempo || 120);
      const speed = Math.max(0.25, clock.playbackSpeed || 1);
      const ticksPerMs = (tempo * speed * 960) / 60000;

      // Extrapolacion acotada desde la ultima muestra recibida del AudioWorklet/AlphaTab
      const sinceSampleMs =
        clock.perfTimestamp > 0
          ? Math.min(240, Math.max(0, framePerf - clock.perfTimestamp))
          : 0;
      const targetTick = clock.tick + sinceSampleMs * ticksPerMs;

      // Avanzar en ticks continuos para evitar micro-tirones entre muestras
      visualTick += dtMs * ticksPerMs;

      const err = targetTick - visualTick;
      if (Math.abs(err) > 640) {
        // Salto grande (loop, seek no notificado o cambio brusco de buffer): snap inmediato
        visualTick = targetTick;
      } else {
        // Convergencia exponencial suave hacia la posicion real
        const alpha = Math.min(0.28, dtMs * 0.012);
        visualTick += err * alpha;
      }

      if (clock.endTick > 0) {
        visualTick = Math.max(0, Math.min(clock.endTick, visualTick));
      } else {
        visualTick = Math.max(0, visualTick);
      }

      lastPausedTick = visualTick;
      lastTranspose = clock.transposeSemitones;
      return { tick: visualTick, dtMs, dirty: true };
    },
  };
}
