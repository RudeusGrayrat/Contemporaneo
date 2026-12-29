"use client";

import { useEffect, useRef } from "react";
import type { Kind } from "../components/instrumentFamily";
import type { PlayerTrack } from "../player/AlphaTabPlayerController";
import {
  computeHomographyFromUnitSquare,
  perspectiveDepthEase,
  projectPoint,
} from "./homography";
import type { GuideLevel } from "./NoteHighwayCard";
import {
  queryNotesInTickWindow,
  type PreciseClockState,
  type TimelineNote,
  type TrackTimeline,
} from "./scoreTimeline";
import {
  ASSET_URLS,
  BLACK_PITCHES,
  CLARINET_KEY_FRACS,
  DEFAULT_GUITAR_PERSPECTIVE_OPTICS,
  DEFAULT_VIOLIN_PERSPECTIVE_OPTICS,
  FLUTE_KEY_FRACS,
  getWindKeys,
  GUITAR_FRONT_OPTICS,
  isStringKind,
  isWindKind,
  NOTE_ES,
  pitchName,
  roundRectPath,
  STRING_PALETTE,
  VIOLIN_FRONT_OPTICS,
  WIND_KEY_TOKENS,
  type StringPhotoOptics,
} from "./stageAssets";
import { createVisualClock } from "./visualClock";

export type HeroVariant = "studio" | "perspective" | "duo";

type Rect = { x: number; y: number; w: number; h: number };

/** Calcula el rectangulo de dibujo CSS `object-fit: contain` dentro de `(cw, ch)`. */
function fitContain(cw: number, ch: number, aspect: number): Rect {
  const boxAspect = cw / Math.max(1, ch);
  if (boxAspect > aspect) {
    const h = ch;
    const w = h * aspect;
    return { x: (cw - w) * 0.5, y: 0, w, h };
  }
  const w = cw;
  const h = w / aspect;
  return { x: 0, y: (ch - h) * 0.5, w, h };
}

/** Calcula el rectangulo de dibujo CSS `object-fit: cover` dentro de `(cw, ch)`. */
function fitCover(cw: number, ch: number, aspect: number): Rect {
  const boxAspect = cw / Math.max(1, ch);
  if (boxAspect > aspect) {
    const w = cw;
    const h = w / aspect;
    return { x: 0, y: (ch - h) * 0.5, w, h };
  }
  const h = ch;
  const w = h * aspect;
  return { x: (cw - w) * 0.5, y: 0, w, h };
}

/**
 * Arco de madera de pernambuco horizontal elegante (sin shadowBlur costoso).
 */
function drawHorizontalBow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  angleRad: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  const half = length * 0.5;

  // Sombra suave proyectada sin shadowBlur
  ctx.beginPath();
  ctx.moveTo(-half + 14, 10);
  ctx.lineTo(half - 6, 8);
  ctx.strokeStyle = "rgba(42, 20, 9, 0.14)";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.stroke();

  // Cerda natural marfil
  ctx.beginPath();
  ctx.moveTo(-half + 18, 5);
  ctx.lineTo(half - 8, 3.8);
  ctx.strokeStyle = "rgba(248, 240, 226, 0.96)";
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Vara de pernambuco con ligera comba
  const stickGrad = ctx.createLinearGradient(-half, 0, half, 0);
  stickGrad.addColorStop(0, "#381508");
  stickGrad.addColorStop(0.2, "#742d14");
  stickGrad.addColorStop(0.75, "#8b3a1b");
  stickGrad.addColorStop(1, "#4e1d0c");
  ctx.beginPath();
  ctx.moveTo(-half, -1.5);
  ctx.quadraticCurveTo(0, 1.4, half, -2);
  ctx.strokeStyle = stickGrad;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.stroke();

  // Entorchado de plata y nuez de ebano con ojo de nacar
  ctx.fillStyle = "#dfd7cb";
  ctx.fillRect(-half + 28, -3.5, 18, 4);
  roundRectPath(ctx, -half + 8, -2.5, 21, 9.5, 2.2);
  ctx.fillStyle = "#1d1614";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-half + 18.5, 2.4, 1.9, 0, Math.PI * 2);
  ctx.fillStyle = "#f2e8d8";
  ctx.fill();
  ctx.fillStyle = "#cbc0b2";
  ctx.fillRect(-half - 3, -3, 7, 3.4);

  ctx.restore();
}

/**
 * 1) CUERDAS ESTUDIO & DUO (Frontal sobre fotografia <img> estatica de GPU)
 *    - En `studio`: luz calida directa en la cuerda + punto 12-TET + arco horizontal animado + "Zona de arco".
 *    - En `duo`: cintas finas cayendo DENTRO del diapason + 4 anillos dorados + arco horizontal limpio.
 */
function renderStringsFrontOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  kind: Kind,
  variant: HeroVariant,
  guideLevel: GuideLevel,
  optics: StringPhotoOptics,
  timeline: TrackTimeline,
  windowNotes: TimelineNote[],
  nowTick: number,
  lookaheadTicks: number,
  transpose: number,
  isPlaying: boolean,
  reducedMotion: boolean,
) {
  const padY = Math.max(8, h * 0.025);
  const drawRect = fitContain(w, h - padY * 2, optics.aspect);
  const imgX = drawRect.x;
  const imgY = padY + drawRect.y;
  const drawW = drawRect.w;
  const drawH = drawRect.h;

  const rawStrings = timeline.strings.length
    ? timeline.strings
    : kind === "guitar" || kind === "bass"
      ? [64, 59, 55, 50, 45, 40]
      : [76, 69, 62, 55];
  const numStrings = rawStrings.length;
  const fretted = timeline.fretted;
  const rowToCol = (stringRow: number) =>
    Math.max(0, Math.min(numStrings - 1, numStrings - 1 - stringRow));

  const nutY = imgY + optics.nutY * drawH;
  const fbEndY = imgY + optics.fbEndY * drawH;
  const bridgeY = imgY + optics.bridgeY * drawH;
  const bowZoneY = fretted ? fbEndY + 26 : imgY + (optics.fbEndY + 0.032) * drawH;

  const fretToY = (fret: number): number => {
    if (fret <= 0) return nutY + 4;
    const scalePx = bridgeY - nutY;
    const ratio = 1 - Math.pow(2, -Math.min(20, fret) / 12);
    return Math.min(fbEndY - 6, nutY + scalePx * ratio);
  };

  const stringXAtY = (col: number, screenY: number): number => {
    const t = Math.max(0, Math.min(1.1, (screenY - nutY) / Math.max(1, bridgeY - nutY)));
    const leftN = optics.nutLeftX + (optics.bridgeLeftX - optics.nutLeftX) * t;
    const rightN = optics.nutRightX + (optics.bridgeRightX - optics.nutRightX) * t;
    const frac = numStrings <= 1 ? 0.5 : col / (numStrings - 1);
    return imgX + (leftN + (rightN - leftN) * frac) * drawW;
  };

  // Notas activas y siguiente
  const activeNotes: TimelineNote[] = [];
  let nextUpcoming: TimelineNote | null = null;
  for (const n of windowNotes) {
    if (n.stringRow === null || n.fret === null) continue;
    if (n.startTick <= nowTick && n.endTick >= nowTick - 25) {
      activeNotes.push(n);
    } else if (n.startTick > nowTick && (!nextUpcoming || n.startTick < nextUpcoming.startTick)) {
      nextUpcoming = n;
    }
  }

  // Numeros discretos 1 2 3 4 a la izquierda del diapason (solo modo Principiante)
  if (guideLevel === "beginner" && variant === "studio") {
    ctx.save();
    ctx.font = "600 10.5px Inter, system-ui, sans-serif";
    ctx.fillStyle = "rgba(116, 94, 80, 0.78)";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    const posFrets = fretted ? [1, 2, 3, 4] : [2, 4, 5, 7];
    posFrets.forEach((f, idx) => {
      const py = fretToY(f);
      const lx = stringXAtY(0, py) - 14;
      ctx.fillText(String(idx + 1), lx, py);
    });
    ctx.restore();
  }

  // En modo DUO, cintas finas dentro del diapason de ebano (fiel a media_1798499653873_c03eee73.jpg)
  if (variant === "duo") {
    const ringY = fbEndY - 6;
    const gap = numStrings > 1 ? Math.abs(stringXAtY(1, ringY) - stringXAtY(0, ringY)) : 20;
    const laneW = Math.max(4.5, Math.min(9, gap * 0.58));

    for (const n of windowNotes) {
      if (n.stringRow === null || n.fret === null) continue;
      const col = rowToCol(n.stringRow);
      const pal = STRING_PALETTE[col % STRING_PALETTE.length];
      const headDt = n.startTick - nowTick;
      const tailDt = n.endTick - nowTick;
      if (headDt > lookaheadTicks || tailDt < -20) continue;

      const yHead = Math.min(ringY, ringY - (headDt / lookaheadTicks) * (ringY - nutY));
      const yTail = Math.max(nutY, ringY - (tailDt / lookaheadTicks) * (ringY - nutY));
      if (yHead <= yTail + 2) continue;

      const xH = stringXAtY(col, yHead);
      const xT = stringXAtY(col, yTail);

      ctx.save();
      const grad = ctx.createLinearGradient(xT, yTail, xH, yHead);
      grad.addColorStop(0, "rgba(255,248,238,0.08)");
      grad.addColorStop(0.55, pal.core);
      grad.addColorStop(1, pal.main);
      ctx.beginPath();
      ctx.moveTo(xT - laneW * 0.45, yTail);
      ctx.lineTo(xT + laneW * 0.45, yTail);
      ctx.lineTo(xH + laneW * 0.52, yHead);
      ctx.lineTo(xH - laneW * 0.52, yHead);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Medallon crema compacto si aun esta viajando
      if (headDt > 60) {
        const r = Math.max(6.5, Math.min(9, gap * 0.42));
        ctx.beginPath();
        ctx.arc(xH, yHead, r, 0, Math.PI * 2);
        ctx.fillStyle = "#faf0e2";
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = pal.main;
        ctx.stroke();
        ctx.fillStyle = "#241610";
        ctx.font = `700 ${Math.round(r * 1.1)}px Inter, system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(n.fret), xH, yHead + 0.5);
      }
      ctx.restore();
    }

    // 4 (o 6) anillos dorados delicados sobre el extremo del diapason
    const rRing = Math.max(4.5, Math.min(7.5, gap * 0.46));
    for (let col = 0; col < numStrings; col += 1) {
      const cx = stringXAtY(col, ringY);
      const hit = activeNotes.some((n) => n.stringRow !== null && rowToCol(n.stringRow) === col);
      const pal = STRING_PALETTE[col % STRING_PALETTE.length];
      if (hit) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const bloom = ctx.createRadialGradient(cx, ringY, 1, cx, ringY, rRing * 2.5);
        bloom.addColorStop(0, "rgba(255, 224, 168, 0.7)");
        bloom.addColorStop(1, "rgba(255, 200, 120, 0)");
        ctx.fillStyle = bloom;
        ctx.beginPath();
        ctx.arc(cx, ringY, rRing * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(cx, ringY, rRing, 0, Math.PI * 2);
      ctx.fillStyle = hit ? pal.core : "rgba(22, 14, 10, 0.25)";
      ctx.fill();
      ctx.lineWidth = hit ? 2 : 1.25;
      ctx.strokeStyle = hit ? "#fff7ea" : "rgba(242, 220, 184, 0.78)";
      ctx.stroke();
    }
  }

  // Brillo luminoso aditivo directo sobre las cuerdas activas + punto dorado 12-TET en el diapason
  for (const active of activeNotes) {
    if (active.stringRow === null || active.fret === null) continue;
    const col = rowToCol(active.stringRow);
    const pal = STRING_PALETTE[col % STRING_PALETTE.length];
    const stopY = fretToY(active.fret);
    const stopX = stringXAtY(col, stopY);
    const bridgeX = stringXAtY(col, bridgeY);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // Haz suave sobre la cuerda vibrante
    const vib = isPlaying && !reducedMotion ? Math.sin(nowTick * 0.14 + col) * 1.4 : 0;
    const midY = (stopY + bridgeY) * 0.52;
    const midX = (stopX + bridgeX) * 0.5 + vib;

    ctx.beginPath();
    ctx.moveTo(stopX, stopY);
    ctx.quadraticCurveTo(midX, midY, bridgeX, bridgeY);
    ctx.strokeStyle = pal.glow;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(stopX, stopY);
    ctx.quadraticCurveTo(midX, midY, bridgeX, bridgeY);
    ctx.strokeStyle = "#fff1d0";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Resplandor radial en la posicion del dedo (solo estudio)
    if (variant === "studio") {
      const fingerBloom = ctx.createRadialGradient(stopX, stopY, 2, stopX, stopY, 22);
      fingerBloom.addColorStop(0, "rgba(255, 232, 184, 0.92)");
      fingerBloom.addColorStop(0.45, pal.glow);
      fingerBloom.addColorStop(1, "rgba(255, 180, 100, 0)");
      ctx.fillStyle = fingerBloom;
      ctx.beginPath();
      ctx.arc(stopX, stopY, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Destello de resina en la zona de arco
    if (!fretted) {
      const bowX = stringXAtY(col, bowZoneY);
      const resinBloom = ctx.createRadialGradient(bowX, bowZoneY, 2, bowX, bowZoneY, 34);
      resinBloom.addColorStop(0, "rgba(255, 240, 198, 0.85)");
      resinBloom.addColorStop(0.4, "rgba(232, 168, 92, 0.4)");
      resinBloom.addColorStop(1, "rgba(232, 168, 92, 0)");
      ctx.fillStyle = resinBloom;
      ctx.beginPath();
      ctx.arc(bowX, bowZoneY, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Marca editorial discreta sobre el dedo en vista estudio
    if (variant === "studio") {
      ctx.save();
      ctx.beginPath();
      ctx.arc(stopX, stopY, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.main;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = "#fff8ee";
      ctx.stroke();

      ctx.fillStyle = "#fffaf4";
      ctx.font = "700 9.5px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(active.fret), stopX, stopY + 0.5);
      ctx.restore();
    }
  }

  // Contorno sutil de la siguiente posicion en vista estudio
  if (variant === "studio" && nextUpcoming && nextUpcoming.stringRow !== null && nextUpcoming.fret !== null) {
    const col = rowToCol(nextUpcoming.stringRow);
    const pal = STRING_PALETTE[col % STRING_PALETTE.length];
    const ny = fretToY(nextUpcoming.fret);
    const nx = stringXAtY(col, ny);
    ctx.save();
    ctx.beginPath();
    ctx.arc(nx, ny, 7, 0, Math.PI * 2);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = pal.light;
    ctx.stroke();
    ctx.restore();
  }

  // Arco horizontal de pernambuco animado sobre la zona de arco (violin/viola/cello)
  if (!fretted) {
    const activeLead = activeNotes[0];
    // Alterna suavemente direccion de arco segun el indice de nota / compas
    const bowPhase = activeLead ? (activeLead.id % 2 === 0 ? 1 : -1) : 1;
    const strokeProgress =
      activeLead && !reducedMotion
        ? Math.max(0, Math.min(1, (nowTick - activeLead.startTick) / Math.max(240, activeLead.durationTicks)))
        : 0.5;
    const bowDrift = isPlaying && !reducedMotion ? (strokeProgress - 0.5) * bowPhase * Math.min(72, drawW * 0.28) : 0;
    const bowLen = Math.min(w * 0.86, drawH * 0.92);
    const centerX = imgX + drawW * 0.5;
    const angle = variant === "studio" ? -0.11 : 0.03;

    drawHorizontalBow(ctx, centerX + bowDrift, bowZoneY, bowLen, angle);

    // Anotacion editorial "Zona de arco" en vista Estudio Principiante
    if (variant === "studio" && guideLevel === "beginner") {
      const labelX = Math.max(12, imgX - 24);
      const labelY = bowZoneY - 24;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(labelX + 52, labelY + 6);
      ctx.lineTo(imgX + drawW * 0.32, bowZoneY - 2);
      ctx.strokeStyle = "rgba(92, 68, 54, 0.55)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#523d32";
      ctx.font = "600 11.5px Inter, system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText("Zona de arco", labelX + 46, labelY);
      ctx.restore();
    }
  }
}

/**
 * 2) CUERDAS PERSPECTIVA 3D (fiel a media_1798499631517_343d68e9.jpg):
 *    Proyeccion homografica exacta de cintas luminosas, medallones escalados por profundidad
 *    y anillos dorados con bloom sobre la fotografia real en perspectiva diagonal.
 */
function renderStringsPerspectiveOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  kind: Kind,
  guideLevel: GuideLevel,
  timeline: TrackTimeline,
  windowNotes: TimelineNote[],
  nowTick: number,
  lookaheadTicks: number,
  isPlaying: boolean,
  reducedMotion: boolean,
) {
  const fretted = kind === "guitar" || kind === "bass";
  const optics = fretted ? DEFAULT_GUITAR_PERSPECTIVE_OPTICS : DEFAULT_VIOLIN_PERSPECTIVE_OPTICS;
  const imgRect = fitCover(w, h, optics.aspect);

  const screenQuad = optics.quad.map((p) => ({
    x: imgRect.x + p.x * imgRect.w,
    y: imgRect.y + p.y * imgRect.h,
  })) as [
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number },
  ];

  const H = computeHomographyFromUnitSquare(screenQuad);
  if (!H) return;

  const rawStrings = timeline.strings.length
    ? timeline.strings
    : fretted
      ? [64, 59, 55, 50, 45, 40]
      : [76, 69, 62, 55];
  const numStrings = rawStrings.length;
  const rowToCol = (stringRow: number) =>
    Math.max(0, Math.min(numStrings - 1, numStrings - 1 - stringRow));

  // Rieles luminosos sutiles recorriendo cada cuerda real en perspectiva
  for (let col = 0; col < numStrings; col += 1) {
    const u = numStrings <= 1 ? 0.5 : col / (numStrings - 1);
    const pal = STRING_PALETTE[col % STRING_PALETTE.length];
    const pStart = projectPoint(H, u, 0);
    const pEnd = projectPoint(H, u, 1);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pStart.x, pStart.y);
    ctx.lineTo(pEnd.x, pEnd.y);
    ctx.strokeStyle = pal.soft;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  // Notas activas y proximas
  const activeCols = new Map<number, TimelineNote>();
  const nextCols = new Set<number>();
  let earliestNext = Infinity;

  // Cintas luminosas en perspectiva viajando de v=0 (primer plano inf-izq) hacia v=1 (anillos junto al puente)
  for (let idx = windowNotes.length - 1; idx >= 0; idx -= 1) {
    const n = windowNotes[idx];
    if (n.stringRow === null || n.fret === null) continue;
    const col = rowToCol(n.stringRow);
    const pal = STRING_PALETTE[col % STRING_PALETTE.length];
    const u = numStrings <= 1 ? 0.5 : col / (numStrings - 1);

    const isNow = n.startTick <= nowTick && n.endTick >= nowTick - 25;
    if (isNow) {
      activeCols.set(col, n);
    } else if (n.startTick > nowTick) {
      if (n.startTick < earliestNext - 20) {
        earliestNext = n.startTick;
        nextCols.clear();
        nextCols.add(col);
      } else if (Math.abs(n.startTick - earliestNext) <= 24) {
        nextCols.add(col);
      }
    }

    const headFrac = 1 - (n.startTick - nowTick) / lookaheadTicks;
    const tailFrac = 1 - (n.endTick - nowTick) / lookaheadTicks;
    const vHead = perspectiveDepthEase(Math.min(1, headFrac), 0.92);
    const vTail = perspectiveDepthEase(Math.max(0, Math.min(vHead - 0.03, tailFrac)), 0.92);
    if (vHead <= 0.01 || vTail >= 0.995) continue;

    // Construir cinta trapezoidal escalada por la homografia
    const pHeadL = projectPoint(H, u - 0.055, vHead);
    const pHeadR = projectPoint(H, u + 0.055, vHead);
    const pTailL = projectPoint(H, u - 0.055, vTail);
    const pTailR = projectPoint(H, u + 0.055, vTail);
    const pHeadC = projectPoint(H, u, vHead);
    const pTailC = projectPoint(H, u, vTail);

    ctx.save();
    const grad = ctx.createLinearGradient(pTailC.x, pTailC.y, pHeadC.x, pHeadC.y);
    grad.addColorStop(0, "rgba(255, 240, 210, 0.06)");
    grad.addColorStop(0.35, pal.glow);
    grad.addColorStop(1, isNow ? pal.core : pal.main);

    ctx.beginPath();
    ctx.moveTo(pTailL.x, pTailL.y);
    ctx.lineTo(pTailR.x, pTailR.y);
    ctx.lineTo(pHeadR.x, pHeadR.y);
    ctx.lineTo(pHeadL.x, pHeadL.y);
    ctx.closePath();
    ctx.globalCompositeOperation = isNow ? "lighter" : "source-over";
    ctx.fillStyle = grad;
    ctx.fill();

    // Nucleo brillante de la cinta
    ctx.beginPath();
    ctx.moveTo(pTailC.x, pTailC.y);
    ctx.lineTo(pHeadC.x, pHeadC.y);
    ctx.strokeStyle = isNow ? "#fff2cf" : pal.light;
    ctx.lineWidth = Math.max(1.5, 2.2 * pHeadC.scale);
    ctx.stroke();
    ctx.restore();

    // Medallon numerado de cristal/esmalte escalado con perspectiva real
    if (vHead > 0.05 && vHead < 0.99) {
      const baseR = guideLevel === "beginner" ? 13 : 11;
      const r = Math.max(9.5, Math.min(18, baseR * (0.72 + (1 - vHead) * 0.45)));
      ctx.save();
      ctx.beginPath();
      ctx.arc(pHeadC.x, pHeadC.y, r + 4, 0, Math.PI * 2);
      ctx.fillStyle = pal.glow;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(pHeadC.x, pHeadC.y, r, 0, Math.PI * 2);
      ctx.fillStyle = pal.main;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#fff6e7";
      ctx.stroke();

      ctx.fillStyle = "#fffaf4";
      ctx.font = `700 ${Math.round(r * 0.98)}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(n.fret), pHeadC.x, pHeadC.y + 0.5);
      ctx.restore();
    }
  }

  // Anillos dorados de ataque al final del diapason real (v = 1)
  for (let col = 0; col < numStrings; col += 1) {
    const u = numStrings <= 1 ? 0.5 : col / (numStrings - 1);
    const p = projectPoint(H, u, 1);
    const pal = STRING_PALETTE[col % STRING_PALETTE.length];
    const active = activeCols.has(col);
    const isNext = !active && nextCols.has(col);
    const rx = fretted ? 10.5 : 13.5;
    const ry = rx * 0.86;

    if (active) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const bloom = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, rx * 3.1);
      bloom.addColorStop(0, "rgba(255, 236, 186, 0.9)");
      bloom.addColorStop(0.4, pal.glow);
      bloom.addColorStop(1, "rgba(255, 196, 108, 0)");
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rx * 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, ry, 0.35, 0, Math.PI * 2);
    ctx.fillStyle = active ? "rgba(255, 224, 168, 0.32)" : "rgba(22, 14, 10, 0.2)";
    ctx.fill();
    ctx.lineWidth = active ? 2.6 : isNext ? 2.2 : 1.7;
    ctx.strokeStyle = active
      ? "#fff4cf"
      : isNext
        ? "#f7d496"
        : "rgba(244, 218, 174, 0.78)";
    ctx.stroke();

    // Etiqueta de cuerda debajo del anillo
    const openLabel = NOTE_ES[((rawStrings[numStrings - 1 - col] % 12) + 12) % 12];
    ctx.fillStyle = active ? "#fff8e8" : "#2f2018";
    ctx.font = "700 10.5px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(openLabel, p.x + 2, p.y + ry + 5);
    ctx.restore();
  }

  // Indicador editorial "Arco ↓" / "Arco ↑" sobre el puente en violines/violas/cellos
  if (!fretted) {
    const activeLead = Array.from(activeCols.values())[0];
    const downBow = activeLead ? activeLead.id % 2 === 0 : true;
    const anchorX = imgRect.x + optics.bowAnchor.x * imgRect.w;
    const anchorY = imgRect.y + optics.bowAnchor.y * imgRect.h;
    const pulseY = isPlaying && !reducedMotion ? Math.sin(nowTick * 0.04) * 2.5 : 0;

    ctx.save();
    ctx.fillStyle = "#5a4134";
    ctx.font = "600 13px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(downBow ? "Arco ↓" : "Arco ↑", anchorX, anchorY - 46 + pulseY);
    ctx.strokeStyle = "rgba(182, 114, 62, 0.75)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(anchorX, anchorY - 36 + pulseY);
    ctx.lineTo(anchorX, anchorY - 18 + pulseY);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * 3) PIANO CONCERT GRAND WALNUT (fiel a media_1798499653873_c03eee73.jpg):
 *    Mueble real de madera de nogal (`<img>` superior + fieltro escarlata), rango inteligente de 2.5-3.5 octavas,
 *    reticula ritmica, columnas de luz sedosas verticales con desvanecimiento total y bloom aditivo en las teclas.
 */
function renderPianoOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  track: PlayerTrack,
  timeline: TrackTimeline,
  windowNotes: TimelineNote[],
  nowTick: number,
  lookaheadTicks: number,
  transpose: number,
) {
  const [lowRaw, highRaw] = track.range ?? [48, 76];
  // Rango compacto centrado para teclas anchas y legibles (max 28 teclas blancas)
  const centerMidi = Math.round(((lowRaw + highRaw) * 0.5) + transpose);
  const halfSpan = Math.min(20, Math.max(15, Math.ceil((highRaw - lowRaw) * 0.5) + 3));
  const firstMidi = Math.max(24, Math.floor((centerMidi - halfSpan) / 12) * 12);
  const lastMidi = Math.min(108, Math.max(firstMidi + 23, Math.ceil((centerMidi + halfSpan + 1) / 12) * 12 - 1));

  const whiteMidis: number[] = [];
  for (let m = firstMidi; m <= lastMidi; m += 1) {
    if (!BLACK_PITCHES.has(((m % 12) + 12) % 12)) whiteMidis.push(m);
  }

  const padX = Math.max(14, w * 0.032);
  const kbWidth = w - padX * 2;
  const whiteW = kbWidth / Math.max(1, whiteMidis.length);
  const kbHeight = Math.min(Math.max(96, h * 0.255), 140);
  const kbTopY = h - kbHeight - 18;
  const fallboardH = Math.min(54, Math.max(30, h * 0.11));
  const highwayTopY = 0;
  const highwayH = kbTopY - highwayTopY;

  const whiteIndexMap = new Map<number, number>();
  whiteMidis.forEach((m, idx) => whiteIndexMap.set(m, idx));

  const getKeyRect = (midi: number): { x: number; w: number; isBlack: boolean } | null => {
    if (midi < firstMidi || midi > lastMidi) return null;
    const isBlack = BLACK_PITCHES.has(((midi % 12) + 12) % 12);
    if (!isBlack) {
      const idx = whiteIndexMap.get(midi);
      if (idx === undefined) return null;
      return { x: padX + idx * whiteW, w: whiteW, isBlack: false };
    }
    const prevWhiteIdx = whiteIndexMap.get(midi - 1);
    if (prevWhiteIdx === undefined) return null;
    const bw = whiteW * 0.62;
    return { x: padX + (prevWhiteIdx + 1) * whiteW - bw * 0.5, w: bw, isBlack: true };
  };

  // 1. Reticula ritmica editorial horizontal (compases y pulsos)
  ctx.save();
  for (const m of timeline.measures) {
    if (m.startTick > nowTick + lookaheadTicks) break;
    if (m.endTick < nowTick) continue;
    const beatTicks = Math.max(240, Math.round(3840 / Math.max(1, m.denominator)));
    for (let t = m.startTick; t < m.endTick; t += beatTicks) {
      const dt = t - nowTick;
      if (dt < 0 || dt > lookaheadTicks) continue;
      const y = kbTopY - (dt / lookaheadTicks) * highwayH;
      ctx.beginPath();
      ctx.moveTo(padX, y);
      ctx.lineTo(padX + kbWidth, y);
      ctx.strokeStyle =
        t === m.startTick ? "rgba(155, 126, 102, 0.22)" : "rgba(155, 126, 102, 0.11)";
      ctx.lineWidth = t === m.startTick ? 1.15 : 0.8;
      ctx.stroke();
    }
  }
  ctx.restore();

  // Notas activas y proximas
  const activeMidis = new Map<number, TimelineNote>();
  const upcomingMidis = new Set<number>();
  let earliestNext = Infinity;
  for (const n of windowNotes) {
    const shifted = n.midi + transpose;
    if (n.startTick <= nowTick && n.endTick >= nowTick - 25) {
      activeMidis.set(shifted, n);
    } else if (n.startTick > nowTick) {
      if (n.startTick < earliestNext - 18) {
        earliestNext = n.startTick;
        upcomingMidis.clear();
        upcomingMidis.add(shifted);
      } else if (Math.abs(n.startTick - earliestNext) <= 24) {
        upcomingMidis.add(shifted);
      }
    }
  }

  // 2. Columnas de luz sedosas verticales (sin borde duro de caja!)
  for (const n of windowNotes) {
    const shifted = n.midi + transpose;
    const rect = getKeyRect(shifted);
    if (!rect) continue;
    if (n.startTick > nowTick + lookaheadTicks || n.endTick < nowTick) continue;

    const bottomDt = Math.max(0, n.startTick - nowTick);
    const topDt = Math.min(lookaheadTicks, Math.max(0, n.endTick - nowTick));
    const yBottom = kbTopY - (bottomDt / lookaheadTicks) * highwayH;
    const yTop = kbTopY - (topDt / lookaheadTicks) * highwayH;
    const barH = Math.max(18, yBottom - yTop);
    const barW = Math.max(8, rect.w - (rect.isBlack ? 1 : 4));
    const barX = rect.x + (rect.w - barW) * 0.5;
    const isLeftHand = n.staffIndex > 0;
    const isNow = bottomDt <= 28;

    ctx.save();
    // Seda exterior con fade total arriba
    const silkGrad = ctx.createLinearGradient(0, yBottom - barH, 0, yBottom);
    if (isLeftHand) {
      silkGrad.addColorStop(0, "rgba(74, 48, 36, 0)");
      silkGrad.addColorStop(0.28, "rgba(116, 78, 52, 0.42)");
      silkGrad.addColorStop(0.75, "rgba(198, 148, 72, 0.72)");
      silkGrad.addColorStop(1, "rgba(244, 212, 144, 0.92)");
    } else {
      silkGrad.addColorStop(0, "rgba(184, 75, 34, 0)");
      silkGrad.addColorStop(0.28, "rgba(194, 88, 42, 0.42)");
      silkGrad.addColorStop(0.75, "rgba(218, 118, 66, 0.76)");
      silkGrad.addColorStop(1, "rgba(248, 198, 152, 0.94)");
    }
    roundRectPath(ctx, barX, yBottom - barH, barW, barH, Math.min(7, barW * 0.45));
    ctx.fillStyle = silkGrad;
    ctx.fill();

    // Brillo interior especular sedoso
    const coreW = Math.max(2, barW * 0.34);
    const coreGrad = ctx.createLinearGradient(0, yBottom - barH, 0, yBottom);
    coreGrad.addColorStop(0, "rgba(255, 248, 232, 0)");
    coreGrad.addColorStop(0.8, isNow ? "rgba(255, 246, 224, 0.65)" : "rgba(255, 246, 224, 0.25)");
    coreGrad.addColorStop(1, "rgba(255, 250, 236, 0.78)");
    ctx.fillStyle = coreGrad;
    ctx.fillRect(barX + (barW - coreW) * 0.5, yBottom - barH * 0.85, coreW, barH * 0.85);

    // Capsula discreta de nota dentro del haz
    if (barW >= 16 && barH >= 28) {
      ctx.fillStyle = "rgba(42, 24, 15, 0.78)";
      roundRectPath(ctx, barX + barW * 0.5 - 9, yBottom - 20, 18, 14, 4);
      ctx.fill();
      ctx.fillStyle = "#fff8ee";
      ctx.font = "700 8.5px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(NOTE_ES[((shifted % 12) + 12) % 12], barX + barW * 0.5, yBottom - 12.5);
    }
    ctx.restore();
  }

  // 3. Fieltro escarlata clasico + borde inferior de nogal (la tapa de madera real se pinta en <img> detras!)
  ctx.save();
  // Liston de sombra bajo todo el teclado sobre el papel marfil
  const underShadow = ctx.createLinearGradient(0, kbTopY + kbHeight, 0, kbTopY + kbHeight + 18);
  underShadow.addColorStop(0, "rgba(38, 18, 8, 0.26)");
  underShadow.addColorStop(1, "rgba(38, 18, 8, 0)");
  ctx.fillStyle = underShadow;
  ctx.fillRect(padX - 6, kbTopY + kbHeight + 4, kbWidth + 12, 16);

  // Marco de madera lateral y frontal del teclado
  ctx.fillStyle = "#32180e";
  roundRectPath(ctx, padX - 8, kbTopY - 2, kbWidth + 16, kbHeight + 12, 7);
  ctx.fill();
  ctx.fillStyle = "#8a1e1a";
  ctx.fillRect(padX, kbTopY - 3, kbWidth, 3);
  ctx.restore();

  // 4. Teclas blancas de marfil con bisel 3D y recorrido fisico al pulsarse
  whiteMidis.forEach((m, idx) => {
    const x = padX + idx * whiteW;
    const active = activeMidis.get(m);
    const isNext = !active && upcomingMidis.has(m);
    const pressOffset = active ? 2.5 : 0;
    const keyH = kbHeight - pressOffset;

    ctx.save();
    roundRectPath(ctx, x + 0.6, kbTopY + pressOffset, whiteW - 1.2, keyH, 3.5);
    if (active) {
      const lit = ctx.createLinearGradient(0, kbTopY, 0, kbTopY + keyH);
      lit.addColorStop(0, "#fff2cf");
      lit.addColorStop(0.42, active.staffIndex > 0 ? "#dfb062" : "#e38c56");
      lit.addColorStop(1, active.staffIndex > 0 ? "#b88234" : "#b85224");
      ctx.fillStyle = lit;
    } else {
      const ivory = ctx.createLinearGradient(0, kbTopY, 0, kbTopY + keyH);
      ivory.addColorStop(0, "#e9ddd0");
      ivory.addColorStop(0.12, "#fffdf9");
      ivory.addColorStop(0.9, "#faf3ea");
      ivory.addColorStop(1, "#dfd1c0");
      ctx.fillStyle = ivory;
    }
    ctx.fill();
    ctx.lineWidth = isNext ? 1.8 : 0.9;
    ctx.strokeStyle = isNext ? "#c46233" : "#b8a898";
    ctx.stroke();

    const isC = ((m % 12) + 12) % 12 === 0;
    const neighborWhiteActive =
      whiteW < 28 &&
      ((idx > 0 && activeMidis.has(whiteMidis[idx - 1])) ||
        (idx + 1 < whiteMidis.length && activeMidis.has(whiteMidis[idx + 1])));

    if (active || (isC && !neighborWhiteActive)) {
      ctx.fillStyle = active ? "#fffaf4" : "#7e3b1e";
      ctx.font = "700 9.5px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      const lx = Math.max(padX + 12, Math.min(padX + kbWidth - 12, x + whiteW * 0.5));
      ctx.fillText(pitchName(m), lx, kbTopY + keyH - 5 + pressOffset);
    }
    ctx.restore();
  });

  // 5. Teclas negras de ebano satinado
  const blackH = kbHeight * 0.62;
  for (let m = firstMidi; m <= lastMidi; m += 1) {
    if (!BLACK_PITCHES.has(((m % 12) + 12) % 12)) continue;
    const rect = getKeyRect(m);
    if (!rect) continue;
    const active = activeMidis.get(m);
    const isNext = !active && upcomingMidis.has(m);
    const pressOffset = active ? 2 : 0;

    ctx.save();
    roundRectPath(ctx, rect.x, kbTopY + pressOffset, rect.w, blackH - pressOffset, 3);
    if (active) {
      const bLit = ctx.createLinearGradient(0, kbTopY, 0, kbTopY + blackH);
      bLit.addColorStop(0, "#ffe4b5");
      bLit.addColorStop(1, active.staffIndex > 0 ? "#c08834" : "#c05222");
      ctx.fillStyle = bLit;
    } else {
      const ebony = ctx.createLinearGradient(rect.x, 0, rect.x + rect.w, 0);
      ebony.addColorStop(0, "#241915");
      ebony.addColorStop(0.28, "#4b3830");
      ebony.addColorStop(0.84, "#1a120f");
      ebony.addColorStop(1, "#0f0a08");
      ctx.fillStyle = ebony;
    }
    ctx.fill();
    ctx.lineWidth = isNext ? 1.8 : 0.9;
    ctx.strokeStyle = isNext ? "#f2b082" : "#120c09";
    ctx.stroke();
    ctx.restore();
  }

  // 6. Bloom radial aditivo en la union madera/tecla para cada nota activa
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  activeMidis.forEach((n, midi) => {
    const rect = getKeyRect(midi);
    if (!rect) return;
    const cx = rect.x + rect.w * 0.5;
    const radius = Math.max(20, rect.w * 1.45);
    const bloom = ctx.createRadialGradient(cx, kbTopY, 2, cx, kbTopY, radius);
    if (n.staffIndex > 0) {
      bloom.addColorStop(0, "rgba(255, 232, 168, 0.85)");
      bloom.addColorStop(0.45, "rgba(224, 168, 72, 0.34)");
      bloom.addColorStop(1, "rgba(224, 168, 72, 0)");
    } else {
      bloom.addColorStop(0, "rgba(255, 224, 184, 0.85)");
      bloom.addColorStop(0.45, "rgba(224, 118, 58, 0.36)");
      bloom.addColorStop(1, "rgba(224, 118, 58, 0)");
    }
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(cx, kbTopY, radius, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // Variable usada para coordinar posicion CSS del mueble de nogal en el componente
  void fallboardH;
}

/**
 * 4) VIENTOS VERTICALES (Flauta Boehm de plata y Clarinete de granadillo — fiel a media_1798499662376_dd2567de.jpg):
 *    Fotografia real rotada 90° (vertical) en <img> estatico + luces cobrizas calibradas sobre las llaves
 *    + ondas sedosas doradas de dinamica de aire emergiendo desde la campana inferior.
 */
function renderWindsVerticalOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  kind: Kind,
  windowNotes: TimelineNote[],
  nowTick: number,
  transpose: number,
  isPlaying: boolean,
  reducedMotion: boolean,
) {
  const isFlute = kind === "flute";
  const keyFracs = isFlute ? FLUTE_KEY_FRACS : CLARINET_KEY_FRACS;
  const bodyAspect = isFlute ? 92 / 960 : 134 / 960; // ya vertical (ancho / alto)
  const drawH = Math.max(240, h * 0.82);
  const drawW = Math.max(38, drawH * bodyAspect);
  const topY = Math.max(12, h * 0.045);
  const centerX = w * 0.5;

  // Detectar nota activa y proxima
  let activeNote: TimelineNote | null = null;
  let nextNote: TimelineNote | null = null;
  for (const n of windowNotes) {
    if (n.startTick <= nowTick && n.endTick >= nowTick - 25) activeNote = n;
    else if (n.startTick > nowTick && (!nextNote || n.startTick < nextNote.startTick)) nextNote = n;
  }

  // 1. Ondas sedosas doradas de dinamica de aire bajo la campana/pie
  const bellY = topY + drawH - 6;
  const breathEnergy = activeNote ? 1 : 0.38;
  const phase = isPlaying && !reducedMotion ? nowTick * 0.008 : 0.4;

  ctx.save();
  for (let i = -3; i <= 3; i += 1) {
    const spread = 42 + Math.abs(i) * 28;
    const sway = Math.sin(phase + i * 0.8) * 10 * breathEnergy;
    const grad = ctx.createLinearGradient(centerX, bellY, centerX + i * spread, h);
    grad.addColorStop(0, `rgba(218, 166, 94, ${0.32 * breathEnergy})`);
    grad.addColorStop(0.65, `rgba(228, 188, 128, ${0.14 * breathEnergy})`);
    grad.addColorStop(1, "rgba(228, 188, 128, 0)");

    ctx.beginPath();
    ctx.moveTo(centerX + i * 5, bellY);
    ctx.bezierCurveTo(
      centerX + i * 18 + sway,
      bellY + 34,
      centerX + i * spread * 0.72 - sway,
      h - 14,
      centerX + i * spread,
      h + 6,
    );
    ctx.strokeStyle = grad;
    ctx.lineWidth = 10 - Math.abs(i) * 1.1;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  ctx.restore();

  // Etiqueta discreta de dinamica de aire
  ctx.save();
  ctx.fillStyle = "#5f493d";
  ctx.font = "italic 600 12px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText(activeNote ? "mp → mf" : "pp", centerX + drawW * 0.75 + 24, bellY - 38);
  ctx.font = "500 10.5px Inter, system-ui, sans-serif";
  ctx.fillStyle = "#7e695c";
  ctx.fillText("Dinámica de aire", centerX + drawW * 0.75 + 24, bellY - 22);
  ctx.restore();

  // 2. Luces cobrizas/doradas aditivas calibradas sobre las llaves reales del instrumento vertical
  const activeKeys = activeNote
    ? getWindKeys(activeNote.writtenMidi + transpose, isFlute)
    : "";
  const nextKeys =
    !activeNote && nextNote
      ? getWindKeys(nextNote.writtenMidi + transpose, isFlute)
      : "";
  const keyR = Math.max(6.5, Math.min(11, drawW * 0.2));

  WIND_KEY_TOKENS.forEach((tok, idx) => {
    const ky = topY + keyFracs[idx] * drawH;
    const kx = centerX;
    const down = activeKeys.includes(tok);
    const nextDown = !down && nextKeys.includes(tok);

    if (down) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const glow = ctx.createRadialGradient(kx, ky, 1, kx, ky, keyR * 2.8);
      glow.addColorStop(0, "rgba(255, 224, 178, 0.92)");
      glow.addColorStop(0.45, "rgba(218, 114, 58, 0.45)");
      glow.addColorStop(1, "rgba(218, 114, 58, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(kx, ky, keyR * 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(kx, ky, keyR, 0, Math.PI * 2);
    ctx.fillStyle = down ? "rgba(202, 92, 42, 0.88)" : "rgba(255, 250, 240, 0.22)";
    ctx.fill();
    ctx.lineWidth = down ? 2 : nextDown ? 1.8 : 1.1;
    ctx.strokeStyle = down ? "#fff5e6" : nextDown ? "#df7a44" : "rgba(255, 244, 228, 0.55)";
    ctx.stroke();
    ctx.restore();
  });
}

export default function InstrumentHeroStage({
  track,
  timeline,
  kind,
  variant,
  guideLevel,
  getPreciseClock,
}: {
  track: PlayerTrack;
  timeline: TrackTimeline | undefined;
  kind: Kind;
  variant: HeroVariant;
  guideLevel: GuideLevel;
  getPreciseClock: () => PreciseClockState;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pianoFallboardRef = useRef<HTMLDivElement>(null);
  const windImgRef = useRef<HTMLImageElement>(null);
  const canvasDirtyRef = useRef(true);
  const sizeRef = useRef({ w: 640, h: 420, dpr: 1 });

  const isString = isStringKind(kind);
  const isWind = isWindKind(kind);
  const isFretted = kind === "guitar" || kind === "bass";
  const usePerspective = isString && variant === "perspective";

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(220, Math.floor(rect.height));
      const nextCanvasW = Math.floor(w * dpr);
      const nextCanvasH = Math.floor(h * dpr);
      sizeRef.current = { w, h, dpr };
      if (canvas.width !== nextCanvasW || canvas.height !== nextCanvasH) {
        canvas.width = nextCanvasW;
        canvas.height = nextCanvasH;
        canvasDirtyRef.current = true;
      }

      // Sincronizar posicion exacta en pixeles del mueble de nogal del piano con renderPianoOverlay
      if (pianoFallboardRef.current) {
        const padX = Math.max(14, w * 0.032);
        const kbWidth = w - padX * 2;
        const kbHeight = Math.min(Math.max(96, h * 0.255), 140);
        const kbTopY = h - kbHeight - 18;
        const fallboardH = Math.min(62, Math.max(36, h * 0.125));
        const el = pianoFallboardRef.current;
        el.style.left = `${padX - 8}px`;
        el.style.width = `${kbWidth + 16}px`;
        el.style.top = `${kbTopY - fallboardH + 1}px`;
        el.style.height = `${fallboardH}px`;
      }

      // Sincronizar ancho (= altura final al rotar 90°) de flauta/clarinete vertical con renderWindsVerticalOverlay
      if (windImgRef.current) {
        const drawH = Math.max(240, h * 0.82);
        const topY = Math.max(12, h * 0.045);
        const el = windImgRef.current;
        el.style.width = `${drawH}px`;
        el.style.top = `${topY + drawH * 0.5}px`;
        el.style.left = `${w * 0.5}px`;
      }
    };

    updateSize();
    canvasDirtyRef.current = true;
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);
    return () => ro.disconnect();
  }, [kind, variant]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const visualClock = createVisualClock();
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lookaheadTicks = guideLevel === "beginner" ? 4800 : 3400;
    const tailTicks = 480;
    let rafId = 0;
    let lastLayoutKey = "";

    const effectiveTimeline: TrackTimeline = timeline ?? {
      trackIndex: track.index,
      kind,
      strings: [],
      fretted: isFretted,
      notes: [],
      measures: [],
    };

    const renderFrame = (framePerf: number) => {
      const clock = getPreciseClock();
      const stepped = visualClock.step(clock, framePerf);
      const { w, h, dpr } = sizeRef.current;
      const layoutKey = `${w}x${h}x${variant}x${guideLevel}x${kind}x${track.index}`;

      if (canvasDirtyRef.current || stepped.dirty || layoutKey !== lastLayoutKey) {
        canvasDirtyRef.current = false;
        lastLayoutKey = layoutKey;
        const windowNotes = queryNotesInTickWindow(
          effectiveTimeline,
          stepped.tick,
          lookaheadTicks,
          tailTicks,
        );

        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        if (kind === "piano") {
          renderPianoOverlay(
            ctx,
            w,
            h,
            track,
            effectiveTimeline,
            windowNotes,
            stepped.tick,
            lookaheadTicks,
            clock.transposeSemitones,
          );
        } else if (isWind) {
          renderWindsVerticalOverlay(
            ctx,
            w,
            h,
            kind,
            windowNotes,
            stepped.tick,
            clock.transposeSemitones,
            clock.isPlaying,
            reducedMotion,
          );
        } else if (isString) {
          if (usePerspective) {
            renderStringsPerspectiveOverlay(
              ctx,
              w,
              h,
              kind,
              guideLevel,
              effectiveTimeline,
              windowNotes,
              stepped.tick,
              lookaheadTicks,
              clock.isPlaying,
              reducedMotion,
            );
          } else {
            renderStringsFrontOverlay(
              ctx,
              w,
              h,
              kind,
              variant,
              guideLevel,
              isFretted ? GUITAR_FRONT_OPTICS : VIOLIN_FRONT_OPTICS,
              effectiveTimeline,
              windowNotes,
              stepped.tick,
              lookaheadTicks,
              clock.transposeSemitones,
              clock.isPlaying,
              reducedMotion,
            );
          }
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [
    getPreciseClock,
    guideLevel,
    isFretted,
    isString,
    isWind,
    kind,
    timeline,
    track,
    usePerspective,
    variant,
  ]);

  // Pintar tambien cuando cambian la pista, modo o nivel aunque el audio este pausado
  useEffect(() => {
    canvasDirtyRef.current = true;
  }, [kind, variant, guideLevel, timeline, track.index]);

  // Filtro de barniz sutil para diferenciar viola/chelo en GPU (0 coste por frame)
  const varnishFilter =
    kind === "viola"
      ? "sepia(0.08) saturate(1.06) brightness(0.96)"
      : kind === "cello"
        ? "sepia(0.12) saturate(1.1) brightness(0.92)"
        : "none";

  return (
    <div ref={containerRef} className="relative h-full w-full min-h-[240px] select-none overflow-hidden">
      {/* CAPA 1: Fotografia estatica en GPU (0 ms por frame en rAF!) */}
      {isString && usePerspective ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={isFretted ? ASSET_URLS.guitarPerspective : ASSET_URLS.violinPerspective}
          alt={track.name}
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{
            filter: varnishFilter !== "none" ? varnishFilter : undefined,
            maskImage:
              "radial-gradient(ellipse 96% 96% at 48% 52%, #000 72%, rgba(0,0,0,0) 100%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 96% 96% at 48% 52%, #000 72%, rgba(0,0,0,0) 100%)",
          }}
        />
      ) : null}

      {isString && !usePerspective ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={isFretted ? ASSET_URLS.guitar : ASSET_URLS.violin}
          alt={track.name}
          draggable={false}
          className="pointer-events-none absolute inset-x-0 top-[2.5%] bottom-[2.5%] mx-auto h-[95%] w-auto max-w-full object-contain"
          style={{
            filter: `${varnishFilter !== "none" ? varnishFilter + " " : ""}drop-shadow(0 18px 26px rgba(42, 20, 9, 0.22))`,
          }}
        />
      ) : null}

      {kind === "piano" ? (
        <div
          ref={pianoFallboardRef}
          className="pointer-events-none absolute overflow-hidden rounded-t-xl shadow-[0_14px_28px_rgba(35,17,8,0.22)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSET_URLS.piano}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="h-[195%] w-full object-cover object-top"
          />
        </div>
      ) : null}

      {isWind ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={windImgRef}
          src={kind === "flute" ? ASSET_URLS.flute : ASSET_URLS.clarinet}
          alt={track.name}
          draggable={false}
          className="pointer-events-none absolute h-auto max-w-none object-contain"
          style={{
            left: "50%",
            top: "45.5%",
            transform: "translate(-50%, -50%) rotate(90deg)",
            transformOrigin: "center center",
            filter: "drop-shadow(12px 6px 16px rgba(42, 20, 9, 0.2))",
          }}
        />
      ) : null}

      {/* CAPA 2: Canvas transparente de efectos de luz, cintas y animaciones (< 0.8 ms por frame) */}
      <canvas
        ref={canvasRef}
        className="relative z-10 block h-full w-full"
        aria-label={`Escenario interactivo de ${track.name}`}
      />
    </div>
  );
}
