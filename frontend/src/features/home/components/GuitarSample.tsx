"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ArrowOutwardRounded from "@mui/icons-material/ArrowOutwardRounded";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import StopRounded from "@mui/icons-material/StopRounded";
import styles from "./home.module.css";

// Primer compás de contemporaneo-demo.full.musicxml. Corcheas a 86 pulsos por minuto.
const positions = [
  ["La3", 57, 3, 2],
  ["Mi4", 64, 1, 0],
  ["La4", 69, 1, 5],
  ["Do5", 72, 1, 8],
  ["Mi5", 76, 1, 12],
] as const;
const phrase = [0, 1, 2, 3, 4, 3, 2, 1];
const step = 30 / 86;
const x = (fret: number) => 26 + 600 * (1 - 2 ** (-fret / 12));
const y = (string: number) => 16 + (string - 1) * 14;
function pluck(ctx: AudioContext, midi: number, time: number) {
  const hz = 440 * 2 ** ((midi - 69) / 12);
  [1, 0.46, 0.24, 0.1, 0.06, 0.03].forEach((amp, i) => {
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain();
    oscillator.frequency.value = hz * (i + 1);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(amp * 0.22, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.05 / (1 + i * 0.3));
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(time);
    oscillator.stop(time + 1.06);
  });
}

export default function GuitarSample() {
  const context = useRef<AudioContext | null>(null);
  const frame = useRef(0);
  const [index, setIndex] = useState(-1);
  const [error, setError] = useState(false);
  const [note, , string, fret] = positions[phrase[Math.max(0, index)]];
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      void context.current?.close();
      context.current = null;
    },
    [],
  );
  function stop() {
    cancelAnimationFrame(frame.current);
    void context.current?.close();
    context.current = null;
    setIndex(-1);
  }
  async function preview() {
    if (context.current) {
      stop();
      return;
    }
    setError(false);
    try {
      const ctx = new AudioContext();
      context.current = ctx;
      await ctx.resume();
      if (context.current !== ctx) return;
      const start = ctx.currentTime + 0.055;
      phrase.forEach((n, i) => pluck(ctx, positions[n][1], start + i * step));
      function sync() {
        const elapsed = ctx.currentTime - start;
        if (elapsed > phrase.length * step + 0.45) {
          stop();
          return;
        }
        setIndex(Math.max(0, Math.min(phrase.length - 1, Math.floor(elapsed / step))));
        frame.current = requestAnimationFrame(sync);
      }
      sync();
    } catch {
      stop();
      setError(true);
    }
  }
  return (
    <div className={styles.sample}>
      <div className={styles.meta}>
        <button
          type="button"
          onClick={preview}
          aria-label={index < 0 ? "Escuchar el primer compás" : "Detener ejemplo"}
        >
          {index < 0 ? <PlayArrowRounded /> : <StopRounded />}
        </button>
        <Link href="/workspace/contemporaneo-demo" aria-label="Guitarra clásica, abrir vista previa en el estudio">
          <b>Guitarra clásica <ArrowOutwardRounded fontSize="inherit" /></b>
          <small>{index < 0 ? "Vista previa" : "Reproduciendo"} · 86 BPM</small>
        </Link>
        <strong>{note}</strong>
      </div>
      <svg
        className={styles.neck}
        viewBox="-8 0 348 102"
        role="img"
        aria-label={note + " · Cuerda " + string + " · Traste " + fret}
      >
        <rect x="21" y="6" width="314" height="90" rx="5" fill="#422819" />
        <rect x="21" y="7" width="6" height="88" rx="2" fill="#ddbf95" />
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1={x(i + 1)} x2={x(i + 1)} y1="7" y2="95" stroke="#b79c85" strokeWidth="1.5" />
        ))}
        {[3, 5, 7, 9, 12].map((n) => (
          <circle key={n} cx={(x(n - 1) + x(n)) / 2} cy="51" r="2.6" fill="#d6b68e" />
        ))}
        {["Mi", "Si", "Sol", "Re", "La", "Mi"].map((s, i) => (
          <g key={i}>
            <text x="14" y={y(i + 1) + 4} textAnchor="end" fontSize="12" fill="#5f514c">
              {s}
            </text>
            <line
              x1="21"
              x2="335"
              y1={y(i + 1)}
              y2={y(i + 1)}
              stroke={i + 1 === string ? "#ffb17a" : "#dac1ab"}
              strokeWidth={i + 1 === string ? 2 : 0.7 + i * 0.17}
            />
          </g>
        ))}
        <g transform={"translate(" + (fret ? (x(fret - 1) + x(fret)) / 2 : 23) + " " + y(string) + ")"}>
          <circle
            key={index}
            r="7"
            fill="#d36328"
            stroke="#ffefc8"
            strokeWidth="2"
            className={index >= 0 ? styles.strike : undefined}
          />
        </g>
      </svg>
      <div className={styles.detail}>
        <span>
          {string}.ª cuerda · {fret ? "traste " + fret : "al aire"}
        </span>
        <span aria-hidden="true" className={styles.steps}>
          {phrase.map((_, i) => (
            <i key={i} data-active={i === index} />
          ))}
        </span>
      </div>
      {error && <span role="alert">No se pudo iniciar el audio.</span>}
    </div>
  );
}
