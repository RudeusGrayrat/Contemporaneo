"use client";

import { useEffect, useRef } from "react";
import type { Kind } from "../components/instrumentFamily";
import type { PreciseClockState, TrackTimeline } from "./scoreTimeline";
import { ASSET_URLS, isWindKind, pitchName } from "./stageAssets";
import { observeStage, wakeStage } from "./visualClock";
import { cuesForFrame, textAt } from "./studyCues";
import { drawStrings } from "./stringStudy";
import { drawDrums } from "./drumStudy";
import { drawWind } from "./windStudy";
import { drawKeys } from "./pianoStudy";
import styles from "./stage.module.css";

let cachedCapoImage: HTMLImageElement | null = null;
function getCapoImage(onReady: () => void): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  if (!cachedCapoImage) {
    const img = new Image();
    img.src = "/workspace/capo.webp";
    cachedCapoImage = img;
  }
  if (!cachedCapoImage.complete) {
    cachedCapoImage.addEventListener("load", onReady, { once: true });
  }
  return cachedCapoImage;
}

type Props = {
  kind: Kind;
  playing: boolean;
  grand: boolean;
  pro: boolean;
  timeline?: TrackTimeline;
  getPreciseClock: () => PreciseClockState;
  label: string;
};

function geometry(kind: Kind, width: number, height: number, grand: boolean) {
  const small = width <= 760;
  const portrait = height > width;
  const usable = Math.max(70, height - (small && height > 460 ? 225 : height > 460 ? 138 : 76));
  let w = Math.min(width * 0.955, usable * 2.42);
  let h = w / 3;
  let angle = 4.3;
  const x = width / 2;
  let y = height * 0.54;
  if (kind === "piano") {
    if (grand) {
      const aspect = 1574 / 1430;
      h = Math.min(height * 2.12, (width * 1.015) / aspect);
      w = h * aspect;
      // Keep the keys above the transport even in landscape.
      y = height * 0.5 - Math.max(0, h - height * 1.6) * 0.14;
    } else {
      w = width * 0.97;
      h = Math.min(usable, w * 0.55);
      y = height * 0.55;
    }
  } else if (kind === "cello") {
    const aspect = 1908 / 689;
    if (portrait) {
      w = Math.min(usable * 1.16, height * 0.78, width * 1.25);
      h = w / aspect;
      angle = 90;
      y = height * 0.5;
    } else {
      w = Math.min(width * 0.85, usable * 1.9);
      h = w / aspect;
      angle = 3;
      y = height * 0.62;
    }
  } else if (kind === "bass") {
    angle = portrait ? 90 : 0;
    w = portrait
      ? Math.min(usable * 1.18, height * 0.82, width * 1.3)
      : Math.min(width * 0.82, usable * 2.15);
    h = w;
    y = height * 0.5;
  } else if (isWindKind(kind)) {
    const flute = kind === "flute";
    angle = portrait ? 90 : 4;
    w = portrait
      ? Math.min(usable * 1.15, height * 0.76, width * 1.25)
      : Math.min(width * 0.94, 960);
    h = w * (flute ? 0.092 : 0.139);
    y = height * 0.5;
  } else if (kind === "drums") {
    const aspect = 1600 / 1207;
    h = Math.min(usable * 1.02, (width * 0.72) / aspect);
    w = h * aspect;
    angle = 0;
    y = height * 0.54;
  } else if (kind === "electricBass") {
    const aspect = 2200 / 687;
    if (portrait) {
      w = Math.min(usable * 1.15, height * 0.78, width * 1.25);
      h = w / aspect;
      angle = 90;
      y = height * 0.5;
    } else {
      w = Math.min(width * 0.9, usable * 2.38);
      h = w / aspect;
      angle = 3.5;
      y = height * 0.6;
    }
  } else if (kind === "electricGuitar") {
    const aspect = 2200 / 735;
    if (portrait) {
      w = Math.min(usable * 1.15, height * 0.78, width * 1.25);
      h = w / aspect;
      angle = 90;
      y = height * 0.5;
    } else {
      w = Math.min(width * 0.9, usable * 2.32);
      h = w / aspect;
      angle = 4;
      y = height * 0.62;
    }
  } else if (kind === "violin" || kind === "viola" || kind === "guitar") {
    if (portrait) {
      w = Math.min(usable * 1.15, height * 0.76, width * 1.25);
      h = w / 3;
      angle = 90;
      y = height * 0.5;
    } else if (kind === "viola") {
      h *= 1.18;
    } else if (kind === "guitar") {
      angle = 6;
    }
  }
  if (kind === "piano") angle = 0;
  return { x, y, w, h, angle };
}

export default function InstrumentHeroStage({
  kind,
  grand,
  playing,
  timeline,
  pro,
  getPreciseClock,
  label,
}: Props) {
  const photo = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const upright = kind === "bass";
  const source = grand
    ? "/workspace/piano-grand.webp"
    : kind === "violin"
      ? "/workspace/violin-perspective.webp"
      : kind === "electricGuitar"
        ? "/workspace/electric-guitar.webp"
        : kind === "electricBass"
          ? "/workspace/electric-bass.webp"
          : kind === "drums"
            ? "/workspace/drums.webp"
            : upright || kind === "cello" || kind === "viola" || kind === "guitar"
              ? "/workspace/" + kind + ".webp"
              : kind === "flute" || kind === "clarinet"
                ? ASSET_URLS[kind]
                : null;

  useEffect(() => {
    const canvas = overlay.current;
    const layer = photo.current;
    const c = canvas?.getContext("2d");
    if (!c || !canvas || !layer) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0,
      height = 0,
      dpr = 1,
      last = -1;
    const syncPhoto = () => {
      if (!width || !height) return;
      const { x, y, w, h, angle } = geometry(kind, width, height, grand);
      Object.assign(layer.style, {
        width: w + "px",
        height: h + "px",
        left: x - w / 2 + "px",
        top: y - h / 2 + "px",
        transform: "rotate(" + (upright ? angle - 90 : angle) + "deg)",
        backgroundImage: source ? "url(" + source + ")" : "none",
        backgroundSize: upright ? "33.33333% 100%" : "100% 100%",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      });
      last = 0;
    };
    const resize = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width;
      height = entry.contentRect.height;
      dpr = Math.min(2, devicePixelRatio);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      syncPhoto();
      wakeStage(getPreciseClock);
    });
    resize.observe(canvas);
    const capoImage =
      (kind === "guitar" || kind === "electricGuitar") && (timeline?.capo ?? 0) > 0
        ? getCapoImage(() => wakeStage(getPreciseClock))
        : null;
    const stop = observeStage(getPreciseClock, (clock, step) => {
      if (!width || !height) return;
      const { x, y, w, h, angle } = geometry(kind, width, height, grand);
      if (last !== 0) {
        syncPhoto();
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, width, height);
      if (!timeline) return;
      const rate = Math.max(0.01, (clock.tempo * clock.playbackSpeed * 960) / 60000);
      const cues = cuesForFrame(timeline, step.tick, rate, pro, !reduced.matches && clock.isPlaying);
      c.save();
      c.translate(x, y);
      c.rotate((angle * Math.PI) / 180);
      c.translate(-w / 2, -h / 2);
      const transpose = clock.transposeSemitones;
      if (kind === "piano") drawKeys(c, timeline, cues, transpose, w, h, grand);
      else if (kind === "drums") drawDrums(c, timeline, cues, w, h);
      else if (isWindKind(kind)) drawWind(c, cues, kind === "flute", w, h, transpose);
      else if (kind === "notes") {
        const notes = cues.active.length ? cues.active : cues.next;
        textAt(
          c,
          { x: w / 2, y: h / 2 },
          notes.map((n) => pitchName(n.midi + transpose)).join(" · ") || "—",
          Math.min(64, w / 8),
          "#ae532c",
        );
      } else drawStrings(c, timeline, cues, w, h, transpose, capoImage);
      c.restore();
    });
    return () => {
      resize.disconnect();
      stop();
    };
  }, [timeline, getPreciseClock, kind, grand, pro, source, upright]);

  return (
    <>
      <div aria-hidden="true" ref={photo} data-harp={grand && playing} className={styles.photo} />
      <canvas role="img" aria-label={label} ref={overlay} className={styles.canvas} />
    </>
  );
}
