"use client";

import { useEffect, useMemo, useRef } from "react";
import type { Kind } from "../components/instrumentFamily";
import type { MeasureSummary, PreciseClockState, TrackTimeline } from "./scoreTimeline";
import { createVisualClock } from "./visualClock";

// Mapa de escalon diatonico dentro de la octava: C=0, D=1, E=2, F=3, G=4, A=5, B=6
const DIATONIC_STEP = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
const IS_SHARP = [false, true, false, true, false, false, true, false, true, false, true, false];

function diatonicIndex(midi: number): number {
  const oct = Math.floor(midi / 12) - 1;
  const pc = ((midi % 12) + 12) % 12;
  return oct * 7 + DIATONIC_STEP[pc];
}

export default function MiniStaffStrip({
  timeline,
  kind,
  currentMeasure,
  currentTick,
  transposeSemitones,
  measuresToShow = 2,
  getPreciseClock,
  title,
  onSeekTick,
}: {
  timeline: TrackTimeline | undefined;
  kind: Kind;
  currentMeasure: number;
  currentTick: number;
  transposeSemitones: number;
  measuresToShow?: 2 | 3;
  getPreciseClock?: () => PreciseClockState;
  title?: string;
  onSeekTick?: (tick: number) => void;
}) {
  const cursorLineRef = useRef<SVGLineElement>(null);
  const cursorDotRef = useRef<SVGCircleElement>(null);
  const cursorGlowRef = useRef<SVGLineElement>(null);

  const useBassClef = kind === "cello" || kind === "bass";
  const bottomLineDiatonic = useBassClef ? 18 : 30;
  const lineSpacing = 7;
  const bottomLineY = 58;

  const visibleBars = useMemo(() => {
    const measures = timeline?.measures ?? [];
    const firstIdx = Math.max(0, Math.min(currentMeasure - 1, Math.max(0, measures.length - 1)));
    const fallbackBar: MeasureSummary = {
      measure: currentMeasure,
      startTick: 0,
      endTick: 3840,
      startMs: 0,
      endMs: 2000,
      tempo: 120,
      numerator: 4,
      denominator: 4,
    };
    const list: MeasureSummary[] = [];
    for (let i = 0; i < measuresToShow; i += 1) {
      const m = measures[firstIdx + i];
      if (m) list.push(m);
    }
    if (!list.length) list.push(fallbackBar);
    return list;
  }, [currentMeasure, measuresToShow, timeline?.measures]);

  const barsWithNotes = useMemo(() => {
    const allNotes = timeline?.notes ?? [];
    return visibleBars.map((bar) => ({
      bar,
      notes: allNotes.filter(
        (n) => n.measure === bar.measure && (kind !== "piano" || n.staffIndex === 0),
      ),
    }));
  }, [kind, timeline?.notes, visibleBars]);

  const leftPad = 64;
  const totalW = measuresToShow === 3 ? 580 : 520;
  const usableW = totalW - leftPad - 18;
  const barWidth = usableW / Math.max(1, visibleBars.length);

  // Calcula X del cursor en coordenadas SVG para un tick dado
  const tickToCursorX = (tick: number): number => {
    for (let i = 0; i < visibleBars.length; i += 1) {
      const b = visibleBars[i];
      if (tick <= b.endTick || i === visibleBars.length - 1) {
        const frac = Math.max(0, Math.min(1, (tick - b.startTick) / Math.max(1, b.endTick - b.startTick)));
        return leftPad + i * barWidth + frac * barWidth;
      }
    }
    return leftPad;
  };

  // Cursor sedoso a 60-120 FPS manipulado directamente en el DOM SVG (0 re-renders React)
  useEffect(() => {
    if (!getPreciseClock) return;
    const visualClock = createVisualClock();
    let rafId = 0;

    const tickFrame = (framePerf: number) => {
      const clock = getPreciseClock();
      const stepped = visualClock.step(clock, framePerf);
      if (stepped.dirty) {
        const x = tickToCursorX(stepped.tick);
        const xStr = x.toFixed(2);
        cursorLineRef.current?.setAttribute("x1", xStr);
        cursorLineRef.current?.setAttribute("x2", xStr);
        cursorGlowRef.current?.setAttribute("x1", xStr);
        cursorGlowRef.current?.setAttribute("x2", xStr);
        cursorDotRef.current?.setAttribute("cx", xStr);
      }
      rafId = requestAnimationFrame(tickFrame);
    };

    rafId = requestAnimationFrame(tickFrame);
    return () => cancelAnimationFrame(rafId);
  });

  const initialCursorX = tickToCursorX(currentTick);

  const noteY = (midi: number) => {
    const stepDiff = diatonicIndex(midi) - bottomLineDiatonic;
    return Math.max(12, Math.min(76, bottomLineY - stepDiff * (lineSpacing * 0.5)));
  };

  const renderBarNotes = (
    notes: (typeof barsWithNotes)[number]["notes"],
    barStart: number,
    barEnd: number,
    xOffset: number,
  ) => {
    const span = Math.max(1, barEnd - barStart);
    return notes.slice(0, 24).map((n) => {
      const displayMidi =
        (kind === "clarinet" || kind === "flute" ? n.writtenMidi : n.midi) + transposeSemitones;
      const frac = Math.max(0.05, Math.min(0.94, (n.startTick - barStart) / span));
      const cx = xOffset + 9 + frac * (barWidth - 18);
      const cy = noteY(displayMidi);
      const active = currentTick >= n.startTick && currentTick < n.endTick;
      const isHalfOrWhole = n.durationTicks >= 1800;
      const isWhole = n.durationTicks >= 3600;
      const stemUp = cy >= 44;
      const sharp = IS_SHARP[((displayMidi % 12) + 12) % 12];

      const needsBottomLedger = cy >= bottomLineY + lineSpacing - 1;
      const needsTopLedger = cy <= bottomLineY - lineSpacing * 5 + 1;

      return (
        <g
          key={n.id}
          onClick={onSeekTick ? () => onSeekTick(n.startTick) : undefined}
          style={onSeekTick ? { cursor: "pointer" } : undefined}
        >
          {needsBottomLedger ? (
            <line
              x1={cx - 7}
              x2={cx + 7}
              y1={bottomLineY + lineSpacing}
              y2={bottomLineY + lineSpacing}
              stroke="#9e8777"
              strokeWidth="1.1"
            />
          ) : null}
          {needsTopLedger ? (
            <line
              x1={cx - 7}
              x2={cx + 7}
              y1={bottomLineY - lineSpacing * 5}
              y2={bottomLineY - lineSpacing * 5}
              stroke="#9e8777"
              strokeWidth="1.1"
            />
          ) : null}
          {sharp ? (
            <text
              x={cx - 7.5}
              y={cy + 3.5}
              fontSize="10"
              fontWeight="700"
              fill={active ? "#a84420" : "#4a3931"}
              textAnchor="end"
            >
              ♯
            </text>
          ) : null}
          <ellipse
            cx={cx}
            cy={cy}
            rx="4.4"
            ry="3.3"
            transform={`rotate(-18 ${cx} ${cy})`}
            fill={isHalfOrWhole ? (active ? "#fde6d5" : "#faf5ee") : active ? "#b64d25" : "#281c17"}
            stroke={active ? "#b64d25" : "#281c17"}
            strokeWidth="1.45"
          />
          {!isWhole ? (
            <line
              x1={stemUp ? cx + 3.9 : cx - 3.9}
              x2={stemUp ? cx + 3.9 : cx - 3.9}
              y1={cy}
              y2={stemUp ? cy - 20 : cy + 20}
              stroke={active ? "#b64d25" : "#281c17"}
              strokeWidth="1.3"
            />
          ) : null}
        </g>
      );
    });
  };

  const firstBar = visibleBars[0];

  return (
    <div
      className="mx-auto w-full rounded-2xl border border-[#e3d5c8] bg-[#fffdf9]/95 px-3 py-2 shadow-[0_10px_28px_rgba(58,34,20,0.07)] backdrop-blur-sm"
      aria-label={`Lectura sincronizada: compás ${firstBar.measure}`}
    >
      {title ? (
        <div className="mb-1 flex items-center justify-between px-1 text-[11px] text-[#7a6355]">
          <strong className="font-bold tracking-[0.08em] text-[#2f2019] uppercase">
            Partitura
          </strong>
          <span className="truncate font-medium">· {title}</span>
        </div>
      ) : null}
      <svg viewBox={`0 0 ${totalW} 82`} className="block h-auto w-full select-none">
        {/* Highlight sutil del compas actual */}
        <rect
          x={leftPad}
          y="14"
          width={barWidth}
          height="54"
          rx="6"
          fill="rgba(184, 82, 42, 0.055)"
        />

        {/* 5 lineas del pentagrama */}
        {[0, 1, 2, 3, 4].map((line) => {
          const ly = bottomLineY - line * lineSpacing;
          return (
            <line
              key={line}
              x1="12"
              x2={totalW - 14}
              y1={ly}
              y2={ly}
              stroke="#c5b1a2"
              strokeWidth="1"
            />
          );
        })}

        {/* Clave y cifra de compas */}
        <text
          x="19"
          y={useBassClef ? "49" : "55"}
          fontSize={useBassClef ? "26" : "33"}
          fontFamily="Georgia, serif"
          fill="#2d201b"
        >
          {useBassClef ? "𝄢" : "𝄞"}
        </text>
        <g fontFamily="Georgia, serif" fontWeight="700" fontSize="12.5" fill="#3a2a23" textAnchor="middle">
          <text x="48" y="42">{firstBar.numerator}</text>
          <text x="48" y="56">{firstBar.denominator}</text>
        </g>

        {/* Numeros de compas y barras divisorias */}
        {barsWithNotes.map(({ bar, notes }, idx) => {
          const xOffset = leftPad + idx * barWidth;
          return (
            <g key={bar.measure}>
              <text
                x={xOffset + 4}
                y="22"
                fontSize="9.5"
                fontWeight={idx === 0 ? "700" : "600"}
                fill={idx === 0 ? "#9a4b29" : "#8b776b"}
              >
                c.{bar.measure}
              </text>
              {idx > 0 ? (
                <line
                  x1={xOffset}
                  x2={xOffset}
                  y1={bottomLineY - lineSpacing * 4}
                  y2={bottomLineY}
                  stroke="#8e796b"
                  strokeWidth="1.2"
                />
              ) : null}
              {renderBarNotes(notes, bar.startTick, bar.endTick, xOffset)}
            </g>
          );
        })}

        <line
          x1={totalW - 14}
          x2={totalW - 14}
          y1={bottomLineY - lineSpacing * 4}
          y2={bottomLineY}
          stroke="#6b564a"
          strokeWidth="1.8"
        />

        {/* Halo y cursor vertical cobre de 60-120 FPS */}
        <line
          ref={cursorGlowRef}
          x1={initialCursorX}
          x2={initialCursorX}
          y1="14"
          y2="68"
          stroke="rgba(218, 108, 52, 0.28)"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <line
          ref={cursorLineRef}
          x1={initialCursorX}
          x2={initialCursorX}
          y1="15"
          y2="66"
          stroke="#c2572b"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle ref={cursorDotRef} cx={initialCursorX} cy="15" r="2.7" fill="#c2572b" />
      </svg>
    </div>
  );
}
