"use client";

import { useEffect, useRef } from "react";
import type { Kind } from "../components/instrumentFamily";
import type { PlayerTrack } from "../player/AlphaTabPlayerController";
import {
  queryNotesInTickWindow,
  type PreciseClockState,
  type TimelineNote,
  type TrackTimeline,
} from "./scoreTimeline";
import {
  getWindKeys,
  isWindKind,
  NOTE_ES,
  pitchClassLabel,
  roundRectPath,
  STRING_PALETTE,
  WIND_KEY_SHORT,
  WIND_KEY_TOKENS,
} from "./stageAssets";
import { createVisualClock } from "./visualClock";

export type GuideLevel = "beginner" | "pro";

export default function NoteHighwayCard({
  track,
  timeline,
  kind,
  guideLevel,
  getPreciseClock,
}: {
  track: PlayerTrack;
  timeline: TrackTimeline | undefined;
  kind: Kind;
  guideLevel: GuideLevel;
  getPreciseClock: () => PreciseClockState;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sizeRef = useRef({ w: 230, h: 320, dpr: 1 });
  const wind = isWindKind(kind);
  const isFlute = kind === "flute";

  const rawStrings = timeline?.strings.length
    ? timeline.strings
    : kind === "guitar" || kind === "bass"
      ? [64, 59, 55, 50, 45, 40]
      : [76, 69, 62, 55];

  // Etiquetas de cuerdas de grave (izquierda) a aguda (derecha)
  const stringLabels = [...rawStrings]
    .reverse()
    .map((midi) => NOTE_ES[((midi % 12) + 12) % 12]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const updateSize = () => {
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(170, Math.floor(rect.width));
      const h = Math.max(200, Math.floor(rect.height));
      sizeRef.current = { w, h, dpr };
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(parent);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const visualClock = createVisualClock();
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lookaheadTicks = guideLevel === "beginner" ? 4800 : 3400; // 5 pulsos vs 3.5 pulsos en 4/4
    const tailTicks = 600;
    let rafId = 0;
    let lastGuideKey = "";

    const renderFrame = (framePerf: number) => {
      const clock = getPreciseClock();
      const stepped = visualClock.step(clock, framePerf);
      const { w, h, dpr } = sizeRef.current;
      const guideKey = `${w}x${h}x${guideLevel}x${kind}x${track.index}`;

      if (stepped.dirty || guideKey !== lastGuideKey || reducedMotion) {
        lastGuideKey = guideKey;
        const nowTick = stepped.tick;
        const windowNotes = queryNotesInTickWindow(timeline, nowTick, lookaheadTicks, tailTicks);

        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const padX = 18;
        const topY = 12;
        const hitY = h * 0.80;
        const bottomY = h - 10;
        const usableH = hitY - topY;
        const usableW = w - padX * 2;

        // Lineas de pulso/compas muy sutiles cayendo por el carril
        if (timeline?.measures.length) {
          ctx.strokeStyle = "rgba(176, 150, 126, 0.16)";
          ctx.lineWidth = 1;
          for (const m of timeline.measures) {
            if (m.startTick > nowTick + lookaheadTicks) break;
            if (m.endTick < nowTick - tailTicks) continue;
            const beatTicks = Math.max(240, Math.round(3840 / Math.max(1, m.denominator)));
            for (let t = m.startTick; t < m.endTick; t += beatTicks) {
              const dt = t - nowTick;
              if (dt < -tailTicks || dt > lookaheadTicks) continue;
              const y = hitY - (dt / lookaheadTicks) * usableH;
              ctx.beginPath();
              ctx.moveTo(padX - 6, y);
              ctx.lineTo(w - padX + 6, y);
              ctx.globalAlpha = t === m.startTick ? 0.9 : 0.4;
              ctx.stroke();
            }
          }
          ctx.globalAlpha = 1;
        }

        // Barra horizontal de ataque
        ctx.beginPath();
        ctx.moveTo(padX - 6, hitY);
        ctx.lineTo(w - padX + 6, hitY);
        ctx.strokeStyle = "rgba(186, 146, 114, 0.55)";
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (wind) {
          // 7 carriles Boehm: P, 1, 2, 3 | 1, 2, 3
          const numCols = WIND_KEY_TOKENS.length;
          const colX = (i: number) => {
            // Pequena separacion visual entre Mano izq. (0..3) y Mano der. (4..6)
            const groupGap = i >= 4 ? 12 : 0;
            const totalUsable = usableW - 12;
            return padX + (i / (numCols - 1)) * totalUsable + groupGap;
          };

          // Guia vertical por cada llave
          for (let i = 0; i < numCols; i += 1) {
            const x = colX(i);
            ctx.beginPath();
            ctx.moveTo(x, topY);
            ctx.lineTo(x, bottomY);
            ctx.strokeStyle = "rgba(186, 152, 126, 0.28)";
            ctx.lineWidth = 1;
            ctx.stroke();
          }

          // Capsulas cobrizas/doradas por cada dedo que se presiona
          const activeCols = new Set<number>();
          let nextNote: TimelineNote | null = null;
          for (const n of windowNotes) {
            if (n.startTick > nowTick && (!nextNote || n.startTick < nextNote.startTick)) {
              nextNote = n;
            }
            const keys = getWindKeys(n.writtenMidi + clock.transposeSemitones, isFlute);
            if (!keys) continue;

            const dt = n.startTick - nowTick;
            const y = hitY - (dt / lookaheadTicks) * usableH;
            if (y < topY - 10 || y > bottomY + 10) continue;

            const isNow = n.startTick <= nowTick && n.endTick >= nowTick - 25;
            const isPast = n.endTick < nowTick;

            for (let i = 0; i < numCols; i += 1) {
              const tok = WIND_KEY_TOKENS[i];
              if (!keys.includes(tok)) continue;
              if (isNow) activeCols.add(i);
              const x = colX(i);
              const cw = Math.min(24, usableW / 8.2);
              const ch = isNow ? 10 : 8;

              ctx.save();
              ctx.globalAlpha = isPast ? 0.35 : isNow ? 1 : 0.88;
              const isRightHand = i >= 4;
              const grad = ctx.createLinearGradient(x, y - ch * 0.5, x, y + ch * 0.5);
              if (isNow) {
                grad.addColorStop(0, "#f5be96");
                grad.addColorStop(1, "#b44a22");
              } else if (isRightHand) {
                grad.addColorStop(0, "#edd098");
                grad.addColorStop(1, "#c48a3a");
              } else {
                grad.addColorStop(0, "#e9ab84");
                grad.addColorStop(1, "#b95c30");
              }

              roundRectPath(ctx, x - cw * 0.5, y - ch * 0.5, cw, ch, ch * 0.5);
              ctx.fillStyle = grad;
              ctx.fill();
              ctx.strokeStyle = isNow ? "#fff4e4" : "rgba(255, 245, 230, 0.72)";
              ctx.lineWidth = 1;
              ctx.stroke();
              ctx.restore();
            }
          }

          // Anillos de ataque en hitY para las llaves activas / proximas
          const nextKeys = nextNote
            ? getWindKeys(nextNote.writtenMidi + clock.transposeSemitones, isFlute)
            : "";
          for (let i = 0; i < numCols; i += 1) {
            const x = colX(i);
            const active = activeCols.has(i);
            const isNext = !active && nextKeys.includes(WIND_KEY_TOKENS[i]);
            if (active) {
              ctx.save();
              ctx.globalCompositeOperation = "lighter";
              const halo = ctx.createRadialGradient(x, hitY, 2, x, hitY, 16);
              halo.addColorStop(0, "rgba(220, 122, 64, 0.45)");
              halo.addColorStop(1, "rgba(220, 122, 64, 0)");
              ctx.fillStyle = halo;
              ctx.beginPath();
              ctx.arc(x, hitY, 16, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            ctx.beginPath();
            ctx.arc(x, hitY, active ? 6.5 : 5, 0, Math.PI * 2);
            ctx.fillStyle = active ? "#b64d24" : "#fbf5ee";
            ctx.fill();
            ctx.lineWidth = isNext ? 2 : 1.3;
            ctx.strokeStyle = active
              ? "#fff5e5"
              : isNext
                ? "#c46233"
                : "rgba(182, 148, 122, 0.55)";
            ctx.stroke();
          }
        } else {
          // Carril de notas para cuerdas (fiel a media_1798500300071_51b71b91.jpg)
          const numStrings = rawStrings.length;
          const colX = (col: number) =>
            numStrings === 1 ? w * 0.5 : padX + (col / (numStrings - 1)) * usableW;
          const rowToCol = (stringRow: number) =>
            Math.max(0, Math.min(numStrings - 1, numStrings - 1 - stringRow));

          const laneW = Math.min(18, Math.max(10, (usableW / Math.max(1, numStrings)) * 0.34));

          // Guias verticales por cuerda
          for (let col = 0; col < numStrings; col += 1) {
            const x = colX(col);
            const pal = STRING_PALETTE[col % STRING_PALETTE.length];
            ctx.beginPath();
            ctx.moveTo(x, topY);
            ctx.lineTo(x, bottomY);
            ctx.strokeStyle = pal.soft;
            ctx.lineWidth = 2;
            ctx.stroke();
          }

          // Barras de duracion y anticipacion
          const activeByCol = new Map<number, TimelineNote>();
          const nextByCol = new Set<number>();
          let earliestNextTick = Infinity;

          for (const n of windowNotes) {
            if (n.stringRow === null || n.fret === null) continue;
            const col = rowToCol(n.stringRow);
            const pal = STRING_PALETTE[col % STRING_PALETTE.length];
            const isNow = n.startTick <= nowTick && n.endTick >= nowTick - 25;

            if (isNow) {
              activeByCol.set(col, n);
            } else if (n.startTick > nowTick) {
              if (n.startTick < earliestNextTick - 20) {
                earliestNextTick = n.startTick;
                nextByCol.clear();
                nextByCol.add(col);
              } else if (Math.abs(n.startTick - earliestNextTick) <= 24) {
                nextByCol.add(col);
              }
            }

            const headDt = n.startTick - nowTick;
            const tailDt = n.endTick - nowTick;
            const yHead = hitY - (headDt / lookaheadTicks) * usableH;
            const yTail = hitY - (tailDt / lookaheadTicks) * usableH;

            const clippedTop = Math.max(topY, yTail);
            const clippedBot = Math.min(bottomY, yHead);
            if (clippedBot < topY || clippedTop > bottomY) continue;

            const barH = Math.max(10, clippedBot - clippedTop);
            const x = colX(col);

            ctx.save();
            const grad = ctx.createLinearGradient(x, clippedTop, x, clippedBot);
            grad.addColorStop(0, isNow ? pal.core : pal.soft);
            grad.addColorStop(0.35, pal.core);
            grad.addColorStop(1, pal.main);

            roundRectPath(ctx, x - laneW * 0.5, clippedTop, laneW, barH, laneW * 0.5);
            ctx.globalAlpha = n.endTick < nowTick ? 0.36 : isNow ? 1 : 0.88;
            ctx.fillStyle = grad;
            ctx.fill();
            if (isNow) {
              ctx.strokeStyle = "#fff6ea";
              ctx.lineWidth = 1.2;
              ctx.stroke();
            }
            ctx.restore();
          }

          // Medallones de ataque en hitY
          for (let col = 0; col < numStrings; col += 1) {
            const x = colX(col);
            const pal = STRING_PALETTE[col % STRING_PALETTE.length];
            const active = activeByCol.get(col);
            const isNext = !active && nextByCol.has(col);

            if (active) {
              ctx.save();
              ctx.globalCompositeOperation = "lighter";
              const glow = ctx.createRadialGradient(x, hitY, 3, x, hitY, 22);
              glow.addColorStop(0, pal.glow);
              glow.addColorStop(1, "rgba(0,0,0,0)");
              ctx.fillStyle = glow;
              ctx.beginPath();
              ctx.arc(x, hitY, 22, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();

              const r = 12;
              ctx.beginPath();
              ctx.arc(x, hitY, r, 0, Math.PI * 2);
              ctx.fillStyle = pal.main;
              ctx.fill();
              ctx.lineWidth = 2.1;
              ctx.strokeStyle = "#fff8ee";
              ctx.stroke();

              const badgeText =
                guideLevel === "beginner"
                  ? String(active.fret ?? 0)
                  : pitchClassLabel(active.midi + clock.transposeSemitones);
              ctx.fillStyle = "#fffaf4";
              ctx.font = `700 ${guideLevel === "beginner" ? 11.5 : 9.5}px Inter, system-ui, sans-serif`;
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(badgeText, x, hitY + 0.5);
            } else if (isNext) {
              ctx.beginPath();
              ctx.arc(x, hitY, 8.5, 0, Math.PI * 2);
              ctx.fillStyle = "rgba(255, 250, 244, 0.9)";
              ctx.fill();
              ctx.lineWidth = 2;
              ctx.strokeStyle = pal.core;
              ctx.stroke();
            } else {
              ctx.beginPath();
              ctx.arc(x, hitY, 5, 0, Math.PI * 2);
              ctx.fillStyle = "rgba(255, 252, 247, 0.85)";
              ctx.fill();
              ctx.lineWidth = 1.2;
              ctx.strokeStyle = "rgba(182, 152, 128, 0.5)";
              ctx.stroke();
            }
          }
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [getPreciseClock, guideLevel, isFlute, kind, rawStrings.length, timeline, track.index, wind]);

  return (
    <div className="flex h-full min-h-[210px] flex-col rounded-2xl border border-[#e5d8cb] bg-[#fffdf9]/92 px-3 py-2.5 shadow-[0_12px_30px_rgba(58,34,20,0.06)] backdrop-blur-sm">
      <div className="mb-1.5 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold tracking-[0.08em] text-[#3a2820] uppercase">
            {wind ? "Carril de llaves" : "Carril de notas"}
          </span>
          {!wind ? (
            <span className="text-[10px] font-semibold text-[#8c7567]">
              {guideLevel === "beginner" ? "traste / aire" : "nota"}
            </span>
          ) : null}
        </div>

        {wind ? (
          <div className="grid grid-cols-[1.25fr_1fr] gap-2 border-b border-[#efe4da] pb-1 text-center text-[10px] text-[#755f53]">
            <div>
              <div className="font-semibold text-[#5b463b]">Mano izq.</div>
              <div className="mt-0.5 flex justify-between px-1.5 font-bold tabular-nums">
                {WIND_KEY_SHORT.slice(0, 4).map((lbl, idx) => (
                  <span key={`l-${idx}`}>{lbl}</span>
                ))}
              </div>
            </div>
            <div>
              <div className="font-semibold text-[#5b463b]">Mano der.</div>
              <div className="mt-0.5 flex justify-between px-1.5 font-bold tabular-nums">
                {WIND_KEY_SHORT.slice(4).map((lbl, idx) => (
                  <span key={`r-${idx}`}>{lbl}</span>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between border-b border-[#efe4da] px-2 pb-1 text-[11px] font-semibold text-[#5e4a40]">
            {stringLabels.map((lbl, i) => (
              <span key={`${lbl}-${i}`}>{lbl}</span>
            ))}
          </div>
        )}
      </div>

      <div className="relative min-h-0 flex-1">
        <canvas
          ref={canvasRef}
          className="block h-full w-full select-none"
          aria-label={
            wind
              ? `Carril de llaves sincronizado de ${track.name}`
              : `Carril de notas sincronizado de ${track.name}`
          }
        />
      </div>
    </div>
  );
}
