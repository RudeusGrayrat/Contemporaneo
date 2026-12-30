"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Kind } from "../components/instrumentFamily";
import { queryNotesInTickWindow } from "./scoreTimeline";
import type { MeasureSummary, PreciseClockState, TrackTimeline } from "./scoreTimeline";
import { observeStage } from "./visualClock";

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
  pro,
  kind,
  currentMeasure,
  currentTick,
  transposeSemitones,
  measuresToShow = 2,
  getPreciseClock,
  title,
  onSeekTick,
}: {
  pro?: boolean;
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
  const bottomLineDiatonic = useBassClef ? 18 : kind === "viola" ? 24 : 30;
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
    return visibleBars.map((bar) => ({
      bar,
      notes: queryNotesInTickWindow(timeline, bar.startTick, bar.endTick - bar.startTick, 0).filter(
        (n) => n.measure === bar.measure && (kind !== "piano" || n.staffIndex === 0),
      ),
    }));
  }, [kind, timeline, visibleBars]);

  const leftPad = 64;
  const strip = useRef<HTMLDivElement>(null);
  const [totalW, setTotalW] = useState(520);
  useEffect(() => {
    const host = strip.current;
    if (!host) return;
    const observer = new ResizeObserver(([entry]) => {
      setTotalW(Math.max(400, Math.min(1500, Math.round(entry.contentRect.width * 1.17))));
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, []);
  const usableW = totalW - leftPad - 18;
  const barWidth = usableW / Math.max(1, visibleBars.length);

  // Calcula X del cursor en coordenadas SVG para un tick dado
  const tickToCursorX = useCallback(
    (tick: number): number => {
      for (let i = 0; i < visibleBars.length; i += 1) {
        const b = visibleBars[i];
        if (tick <= b.endTick || i === visibleBars.length - 1) {
          const frac = Math.max(0, Math.min(1, (tick - b.startTick) / Math.max(1, b.endTick - b.startTick)));
          return leftPad + i * barWidth + 9 + frac * (barWidth - 18);
        }
      }
      return leftPad;
    },
    [barWidth, visibleBars],
  );

  // Cursor sedoso a 60-120 FPS manipulado directamente en el DOM SVG (0 re-renders React)
  useEffect(() => {
    if (!getPreciseClock) return;
    return observeStage(getPreciseClock, (_, stepped) => {
      const x = tickToCursorX(stepped.tick);
      const xStr = x.toFixed(2);
      cursorLineRef.current?.setAttribute("x1", xStr);
      cursorLineRef.current?.setAttribute("x2", xStr);
      cursorGlowRef.current?.setAttribute("x1", xStr);
      cursorGlowRef.current?.setAttribute("x2", xStr);
      cursorDotRef.current?.setAttribute("cx", xStr);
    });
  }, [getPreciseClock, tickToCursorX]);

  const initialCursorX = tickToCursorX(currentTick);

  const noteY = (midi: number) => {
    const stepDiff = diatonicIndex(midi) - bottomLineDiatonic;
    return Math.max(14, Math.min(69, bottomLineY - stepDiff * (lineSpacing * 0.5)));
  };

  const upcoming = barsWithNotes.flatMap((b) => b.notes).find((n) => n.startTick > currentTick)?.startTick;
  const renderBarNotes = (
    notes: (typeof barsWithNotes)[number]["notes"],
    barStart: number,
    barEnd: number,
    xOffset: number,
  ) => {
    const span = Math.max(1, barEnd - barStart);
    return notes.map((n) => {
      const displayMidi =
        (kind === "clarinet" || kind === "flute"
          ? n.writtenMidi
          : kind === "guitar" || kind === "bass"
            ? n.midi + 12
            : n.midi) + transposeSemitones;
      const frac = (n.startTick - barStart) / span;
      const cx = xOffset + 9 + frac * (barWidth - 18);
      const cy = noteY(displayMidi);
      const active = !pro && currentTick >= n.startTick && currentTick < n.endTick;
      const ink = active
        ? "var(--accent-copper)"
        : !pro && n.startTick === upcoming
          ? "#c18b33"
          : "currentColor";
      const isHalfOrWhole = n.durationTicks >= 1800;
      const isWhole = n.durationTicks >= 3600;
      const stemUp = cy >= 44;
      const sharp = IS_SHARP[((displayMidi % 12) + 12) % 12];

      const needsBottomLedger = cy >= bottomLineY + lineSpacing - 1;
      const needsTopLedger = cy <= bottomLineY - lineSpacing * 5 + 1;

      return (
        <g
          key={n.id}
          role={onSeekTick ? "button" : undefined}
          tabIndex={onSeekTick ? 0 : undefined}
          aria-label={onSeekTick ? "Ir a nota del compás " + n.measure : undefined}
          onKeyDown={(event) => {
            if (onSeekTick && (event.key === "Enter" || event.key === " ")) {
              event.preventDefault();
              onSeekTick(n.startTick);
            }
          }}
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
          <rect x={cx - 9} y={cy - 10} width={18} height={20} fill="transparent" />
          {sharp ? (
            <text x={cx - 7.5} y={cy + 3.5} fontSize="10" fontWeight="700" fill={ink} textAnchor="end">
              ♯
            </text>
          ) : null}
          <ellipse
            cx={cx}
            cy={cy}
            rx="4.4"
            ry="3.3"
            transform={`rotate(-18 ${cx} ${cy})`}
            fill={isHalfOrWhole ? (active ? "#fde6d5" : "#faf5ee") : ink}
            stroke={ink}
            strokeWidth="1.45"
          />
          {!isWhole ? (
            <line
              x1={stemUp ? cx + 3.9 : cx - 3.9}
              x2={stemUp ? cx + 3.9 : cx - 3.9}
              y1={cy}
              y2={stemUp ? cy - 20 : cy + 20}
              stroke={ink}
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
      ref={strip}
      className="mx-auto h-full w-full"
      aria-label={`Lectura sincronizada: compás ${firstBar.measure}`}
    >
      {title ? (
        <div className="mb-1 flex items-center justify-between px-1 text-[11px] text-[#7a6355]">
          <strong className="font-bold tracking-[0.08em] text-[#2f2019] uppercase">Partitura</strong>
          <span className="truncate font-medium">· {title}</span>
        </div>
      ) : null}
      <svg viewBox={`0 9 ${totalW} 65`} className="block h-full w-full select-none">
        {/* Highlight sutil del compas actual */}
        <rect
          x={leftPad}
          y="14"
          width={barWidth}
          height="54"
          rx="6"
          fill={pro ? "none" : "rgba(184, 82, 42, 0.055)"}
        />

        {/* 5 lineas del pentagrama */}
        {[0, 1, 2, 3, 4].map((line) => {
          const ly = bottomLineY - line * lineSpacing;
          return (
            <line key={line} x1="12" x2={totalW - 14} y1={ly} y2={ly} stroke="#c5b1a2" strokeWidth="1" />
          );
        })}

        {/* Clave y cifra de compas */}
        <text
          x="19"
          y={useBassClef ? "49" : "55"}
          fontSize={useBassClef ? "26" : "33"}
          fontFamily="Georgia, serif"
          fill="currentColor"
        >
          {useBassClef ? "𝄢" : kind === "viola" ? "𝄡" : "𝄞"}
        </text>
        <g
          fontFamily="Georgia, serif"
          fontWeight="700"
          fontSize="12.5"
          fill="currentColor"
          textAnchor="middle"
        >
          <text x="48" y="42">
            {firstBar.numerator}
          </text>
          <text x="48" y="56">
            {firstBar.denominator}
          </text>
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
                fill={idx === 0 ? "var(--accent-copper)" : "var(--ink-muted)"}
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
          strokeWidth={pro ? 0 : 8}
          strokeLinecap="round"
        />
        <line
          ref={cursorLineRef}
          x1={initialCursorX}
          x2={initialCursorX}
          y1="15"
          y2="66"
          stroke="#c2572b"
          strokeWidth={pro ? 1.3 : 2.2}
          strokeLinecap="round"
        />
        <circle ref={cursorDotRef} cx={initialCursorX} cy="15" r={pro ? 0 : 2.7} fill="#c2572b" />
      </svg>
    </div>
  );
}
