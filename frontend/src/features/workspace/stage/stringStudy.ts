import type { TimelineNote, TrackTimeline } from "./scoreTimeline";
import { pitchClassLabel, pitchName } from "./stageAssets";
import {
  anticipate,
  contact,
  disc,
  glow,
  gold,
  ivory,
  tau,
  textAt,
  trajectory,
  type Brush,
  type Cues,
  type Point,
} from "./studyCues";

// Photo calibration in source pixels. The two edge strings fan out from nut to bridge.
const CELLO_W = 1908;
const CELLO_H = 689;
const CELLO_NUT: readonly (readonly [number, number])[] = [
  [302 / CELLO_W, 106.6 / CELLO_H],
  [297 / CELLO_W, 114.8 / CELLO_H],
  [292 / CELLO_W, 123.5 / CELLO_H],
  [286 / CELLO_W, 136 / CELLO_H],
];
const CELLO_BRIDGE: readonly (readonly [number, number])[] = [
  [1295 / CELLO_W, 68.3 / CELLO_H],
  [1291 / CELLO_W, 76.5 / CELLO_H],
  [1285 / CELLO_W, 94.4 / CELLO_H],
  [1277 / CELLO_W, 119.2 / CELLO_H],
];
const EG_W = 2200;
const EG_H = 735;
const EG_WIRES = [
  412, 491, 561, 628, 691, 752, 809, 864, 916, 966, 1013, 1057, 1100, 1140, 1179, 1215, 1249, 1282, 1313, 1343, 1370, 1396,
];
const EG_BRIDGE_X = 1852;
const EG_NUT_Y0 = 335;
const EG_NUT_Y1 = 412;
const EG_BRIDGE_Y0 = 313;
const EG_BRIDGE_Y1 = 428;
// Calibrated on frontend/public/workspace/electric-bass.webp (2200x687, 4-string Jazz Bass, 20 frets).
const EB_W = 2200;
const EB_H = 687;
const EB_WIRES = [
  437, 530, 611, 690, 764, 834, 901, 964, 1024, 1081, 1134, 1184, 1231, 1278, 1320, 1361, 1399, 1435, 1468, 1501, 1530,
];
const EB_BRIDGE_X = 2052;
const EB_NUT_Y0 = 310;
const EB_NUT_Y1 = 374;
const EB_BRIDGE_Y0 = 284;
const EB_BRIDGE_Y1 = 400;
const wires = [
  426, 518, 599, 676, 751, 821, 889, 951, 1008, 1063, 1114, 1162, 1207, 1249, 1289, 1327, 1364, 1397, 1426,
  1454,
];

// Measured optical proportions of frontend/public/workspace/capo.webp (151x560 trimmed alpha).
const CAPO_ASPECT = 151 / 560;
const CAPO_BAR_CENTER_X = 0.38;
const CAPO_BAR_TOP = 0.36;
const CAPO_BAR_BOTTOM = 0.985;

export function capoPlacement(
  kind: "guitar" | "electricGuitar",
  capo: number,
  width: number,
  height: number,
) {
  const fret = Math.max(1, Math.min(12, Math.round(capo)));
  const electric = kind === "electricGuitar";
  const table = electric ? EG_WIRES : wires;
  const srcW = electric ? EG_W : 2172;
  const srcH = electric ? EG_H : 724;
  // Clamp just behind the target fret wire (72% from previous wire to target wire),
  // leaving clear space for the strings to seat cleanly against the fret.
  const srcX = table[fret - 1] + (table[fret] - table[fret - 1]) * 0.72;
  let topSrcY: number;
  let botSrcY: number;
  if (electric) {
    const t = (srcX - EG_WIRES[0]) / (EG_BRIDGE_X - EG_WIRES[0]);
    topSrcY = EG_NUT_Y0 + (EG_BRIDGE_Y0 - EG_NUT_Y0) * t;
    botSrcY = EG_NUT_Y1 + (EG_BRIDGE_Y1 - EG_NUT_Y1) * t;
  } else {
    const t = (srcX - 426) / 1489;
    topSrcY = 274 + t * -6;
    botSrcY = 274 + 116 + t * 6;
  }
  const barX = (width * srcX) / srcW;
  const topY = (height * topSrcY) / srcH;
  const botY = (height * botSrcY) / srcH;
  const stringSpan = Math.max(12, botY - topY);
  const neckTop = topY - stringSpan * 0.16;
  const neckBot = botY + stringSpan * 0.15;
  const barH = neckBot - neckTop;
  const h = barH / (CAPO_BAR_BOTTOM - CAPO_BAR_TOP);
  const w = h * CAPO_ASPECT;
  const x = barX - w * CAPO_BAR_CENTER_X;
  const y = neckTop - h * CAPO_BAR_TOP;
  return { x, y, w, h, barX, neckTop, neckBot, fret };
}

function drawCapo(
  c: Brush,
  kind: "guitar" | "electricGuitar",
  capo: number,
  width: number,
  height: number,
  capoImage?: HTMLImageElement | null,
) {
  const box = capoPlacement(kind, capo, width, height);
  c.save();
  c.shadowColor = "rgba(18, 10, 6, 0.48)";
  c.shadowBlur = Math.max(4, box.w * 0.14);
  c.shadowOffsetX = Math.max(2, box.w * 0.08);
  c.shadowOffsetY = Math.max(1.5, box.w * 0.04);
  if (capoImage && capoImage.complete && capoImage.naturalWidth > 0) {
    c.drawImage(capoImage, box.x, box.y, box.w, box.h);
  } else {
    const barW = Math.max(8, box.w * 0.45);
    c.fillStyle = "#1d1b1a";
    c.beginPath();
    c.roundRect(box.barX - barW / 2, box.neckTop, barW, box.neckBot - box.neckTop, barW * 0.35);
    c.fill();
    c.fillStyle = "#a98952";
    c.beginPath();
    c.roundRect(box.barX - barW * 0.65, box.neckTop - barW * 0.8, barW * 1.3, barW * 0.85, barW * 0.3);
    c.fill();
  }
  c.restore();
}
export function stringPoint(
  timeline: TrackTimeline,
  row: number,
  fret: number,
  width: number,
  height: number,
) {
  const guitar = timeline.kind === "guitar";
  const electricGuitar = timeline.kind === "electricGuitar";
  const electricBass = timeline.kind === "electricBass";
  const upright = timeline.kind === "bass";
  const lane = row / Math.max(1, timeline.strings.length - 1);
  const ratio = 1 - 2 ** (-fret / 12);
  if (electricBass) {
    const x =
      fret === 0
        ? EB_WIRES[0]
        : fret === Infinity
          ? EB_BRIDGE_X
          : fret < EB_WIRES.length
            ? (EB_WIRES[fret - 1] + EB_WIRES[fret]) / 2
            : EB_WIRES[0] + (EB_BRIDGE_X - EB_WIRES[0]) * ratio;
    const t = (x - EB_WIRES[0]) / (EB_BRIDGE_X - EB_WIRES[0]);
    const y0 = EB_NUT_Y0 + (EB_BRIDGE_Y0 - EB_NUT_Y0) * t;
    const y1 = EB_NUT_Y1 + (EB_BRIDGE_Y1 - EB_NUT_Y1) * t;
    return {
      x: (width * x) / EB_W,
      y: (height * (y0 + (y1 - y0) * lane)) / EB_H,
    };
  }
  if (electricGuitar) {
    const x =
      fret === 0
        ? EG_WIRES[0]
        : fret === Infinity
          ? EG_BRIDGE_X
          : fret < EG_WIRES.length
            ? (EG_WIRES[fret - 1] + EG_WIRES[fret]) / 2
            : EG_WIRES[0] + (EG_BRIDGE_X - EG_WIRES[0]) * ratio;
    const t = (x - EG_WIRES[0]) / (EG_BRIDGE_X - EG_WIRES[0]);
    const y0 = EG_NUT_Y0 + (EG_BRIDGE_Y0 - EG_NUT_Y0) * t;
    const y1 = EG_NUT_Y1 + (EG_BRIDGE_Y1 - EG_NUT_Y1) * t;
    return {
      x: (width * x) / EG_W,
      y: (height * (y0 + (y1 - y0) * lane)) / EG_H,
    };
  }
  if (timeline.kind === "cello") {
    const i = Math.max(0, Math.min(3, Math.round(row)));
    const [nx, ny] = CELLO_NUT[i];
    const [bx, by] = CELLO_BRIDGE[i];
    return {
      x: width * (nx + (bx - nx) * ratio),
      y: height * (ny + (by - ny) * ratio),
    };
  }
  if (timeline.kind === "bass")
    return {
      x: (width * (343 + 1077 * ratio)) / 2172,
      y: height * (0.5 + (362 - 381 + 40 * lane + ratio * (47 * lane - 25)) / 2172),
    };
  if (timeline.kind === "violin") {
    const x = 500 + 1190 * ratio;
    const nutY = 130 + 39.5 * lane + 16.5 * lane * lane;
    const bridgeY = 180 + 54 * lane + 42 * lane * lane;
    return {
      x: (width * x) / 2172,
      y: (height * (nutY + (bridgeY - nutY) * ratio)) / 724,
    };
  }
  if (timeline.kind === "viola")
    return {
      x: (width * (405 + 1174 * ratio)) / 2172,
      y: (height * (279 + 66 * lane + ratio * (65 * lane - 39))) / 724,
    };
  if (upright)
    return {
      x: (width * (315 + 1056 * ratio)) / 2172,
      y: height * (0.5 + (362 - 380 + 44 * lane + ratio * (44 * lane - 20)) / 2172),
    };
  if (guitar) {
    const x =
      fret === 0 ? wires[0] : fret < wires.length ? (wires[fret - 1] + wires[fret]) / 2 : 426 + 1489 * ratio;
    return {
      x: (width * x) / 2172,
      y: (height * (274 + 116 * lane + ((x - 426) / 1489) * (12 * lane - 6))) / 724,
    };
  }
  return {
    x: (width * (410 + 1158 * ratio)) / 2172,
    y: (height * (274 + 69 * lane + ratio * (44 * lane - 32))) / 724,
  };
}

function bow(
  c: Brush,
  p: Point,
  span: number,
  row: number,
  progress: number,
  dynamic: number,
  upright: boolean,
) {
  c.save();
  c.translate(p.x, p.y);
  c.rotate((upright ? 0.21 : -0.29) + row * 0.041);
  c.translate(0, (progress - 0.5) * span * 0.45 * dynamic);
  const w = Math.max(6, Math.min(15, span * 0.016));
  const top = -span * 0.55,
    end = span * 0.55;
  c.shadowBlur = 5;
  c.shadowOffsetX = 4;
  c.shadowColor = "#31120077";
  c.fillStyle = "#ebd7b5";
  c.fillRect(-0.2 * w, top, 0.42 * w, span * 1.1);
  const wood = c.createLinearGradient(w, 0, 2 * w, 0);
  ["#361709", "#a35d37", "#efb38b", "#74341f", "#391409"].forEach((v, i) => wood.addColorStop(i / 4, v));
  c.strokeStyle = wood;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(0, top);
  c.quadraticCurveTo(w * 2, top - w * 2, w * 1.95, top + w * 3);
  c.quadraticCurveTo(w * 0.75, 0, w * 1.95, end + w * 4);
  c.stroke();
  c.fillStyle = "#201812";
  c.fillRect(-w * 0.3, end - w * 5, w * 2.5, w * 6);
  c.fillStyle = "#d2b997";
  c.fillRect(-w * 0.32, end - w * 5, w * 2.55, w * 0.7);
  disc(c, { x: w * 0.75, y: end - w * 2 }, w * 0.38, ivory);
  c.restore();
}

function vibrate(c: Brush, a: Point, b: Point, age: number, amp: number, guitar: boolean) {
  c.beginPath();
  const power = guitar ? 3.6 * Math.exp(-age / 185) : 1.55 * Math.min(1, age / 40);
  for (let i = 0; i <= 44; i++) {
    const t = i / 44;
    const offset = Math.sin(Math.PI * t) * Math.sin(t * tau * 2 + age * 0.042) * amp * power;
    c.lineTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + offset);
  }
  c.lineWidth = 1.45;
  c.strokeStyle = gold;
  c.stroke();
}

export function drawStrings(
  c: Brush,
  timeline: TrackTimeline,
  cues: Cues,
  width: number,
  height: number,
  transpose: number,
  capoImage?: HTMLImageElement | null,
) {
  const electricGuitar = timeline.kind === "electricGuitar";
  const electricBass = timeline.kind === "electricBass";
  const guitar = timeline.kind === "guitar" || electricGuitar;
  const frettedHorizontal = guitar || electricBass;
  const capo = guitar ? Math.max(0, Math.min(12, Math.round(timeline.capo ?? 0))) : 0;
  const upright = timeline.kind === "bass";
  const r = Math.max(7, Math.min(15, width * (frettedHorizontal ? 0.0085 : 0.011)));
  const playable = (n: TimelineNote) => n.stringRow !== null && n.fret !== null;
  const active = cues.active.filter(playable);
  const next = cues.next.filter(playable);
  const first = active[0];
  const row = first?.stringRow ?? next[0]?.stringRow ?? 1;
  const point = (lane: number, fret: number) => stringPoint(timeline, lane, fret, width, height);
  const pos = (n: TimelineNote) => point(n.stringRow!, n.fret!);
  // Adjacent open strings can be closer than the default pearl diameter.
  // Shrink the rings here instead of moving their centres off the strings.
  const marks = [...active, ...next].map(pos);
  function markRadius(p: Point) {
    let radius = r;
    for (const other of marks) {
      const distance = Math.hypot(p.x - other.x, p.y - other.y);
      if (distance > 0) radius = Math.min(radius, Math.max(3, distance / 2 - 1.5));
    }
    return radius;
  }
  const bridge = (lane: number) => point(lane, Infinity);
  const strike = (lane: number) => point(lane, electricBass ? 29 : electricGuitar ? 27.5 : guitar ? 23 : upright ? 43 : 37);
  const down = first?.stroke ? first.stroke === 2 : (first?.id ?? 1) % 2 === 1;
  const progress = first && cues.motion ? (cues.tick - first.startTick) / first.durationTicks : 0.5;
  if (!cues.pro) {
    c.save();
    c.shadowColor = "#23110b";
    c.shadowBlur = frettedHorizontal ? 0 : 4;
    if (frettedHorizontal) {
      for (const [fret, roman] of (electricGuitar || electricBass
        ? ([
            [1, "I"],
            [3, "III"],
            [5, "V"],
            [7, "VII"],
            [9, "IX"],
            [12, "XII"],
          ] as const)
        : ([
            [1, "I"],
            [3, "III"],
            [5, "V"],
            [7, "VII"],
          ] as const))) {
        const p = point(timeline.strings.length - 1, fret);
        textAt(c, { x: p.x, y: p.y + height * 0.05 + r * 1.6 }, roman, r * 1.2, "#b06038");
      }
    } else if (width > 640) {
      const isCello = timeline.kind === "cello";
      timeline.strings.forEach((m, i) => {
        const p = point(i, isCello ? 11 : 17);
        c.save();
        c.translate(p.x + (upright ? i * 16 - 26 : 0), p.y + (isCello ? (i - 1.5) * 4.5 : 0));
        c.rotate(upright ? -1.26 : -0.075);
        textAt(c, { x: 0, y: 0 }, pitchClassLabel(m), Math.min(isCello ? 12.5 : 14, width * 0.012));
        c.restore();
      });
    }
    c.restore();
  }
  for (const n of active) {
    const p = pos(n),
      b = bridge(n.stringRow!);
    if (cues.motion) vibrate(c, p, b, cues.age(n), cues.intensity(n), frettedHorizontal);
    if (!frettedHorizontal) glow(c, strike(n.stringRow!), r * 2.6, cues.intensity(n));
  }
  if (capo > 0 && (timeline.kind === "guitar" || timeline.kind === "electricGuitar")) {
    drawCapo(c, timeline.kind, capo, width, height, capoImage);
  }
  if (!frettedHorizontal) {
    const p = strike(row);
    const isCello = timeline.kind === "cello";
    bow(
      c,
      p,
      Math.min(
        width * (upright ? 0.5 : isCello ? 0.44 : 0.67),
        height * (upright ? 0.82 : isCello ? 0.58 : 0.76),
      ),
      row,
      down ? progress : 1 - progress,
      first ? cues.intensity(first) : 0.6,
      upright,
    );
    if (first && !cues.pro) {
      const tag = { x: p.x - r * 2, y: p.y - r * 5 };
      c.save();
      c.translate(tag.x, tag.y);
      c.rotate(upright ? -1.26 : -0.075);
      c.fillStyle = ivory;
      c.beginPath();
      c.roundRect(-r * 1.65, -r, r * 3.3, 2 * r, r);
      c.fill();
      textAt(c, { x: 0, y: 0 }, down ? "Π ↓" : "V ↑", r * 1.25, "#8d4a26");
      c.restore();
    }
  } else if (!cues.pro && electricBass) {
    for (const n of active) {
      const p = strike(n.stringRow!);
      const age = cues.age(n);
      glow(c, p, r * 2.3, cues.intensity(n));
      if (cues.motion && age < 320) {
        c.save();
        c.strokeStyle = gold;
        c.globalAlpha = 1 - age / 320;
        c.beginPath();
        c.arc(p.x, p.y, r * 0.9 + age * 0.09, 0, tau);
        c.stroke();
        c.restore();
      }
      const pluckLabel = n.id % 2 === 1 ? "i" : "m";
      disc(c, p, r * 0.9, "#a94f2e");
      textAt(c, p, pluckLabel, r * 1.15);
    }
  } else if (!cues.pro && electricGuitar) {
    // Pick / pua strike pulse over the pickguard zone between neck and middle pickups.
    for (const n of active) {
      const p = strike(n.stringRow!);
      const age = cues.age(n);
      glow(c, p, r * 2.1, cues.intensity(n));
      if (cues.motion && age < 360) {
        c.save();
        c.strokeStyle = gold;
        c.globalAlpha = 1 - age / 360;
        for (const factor of [1, 1.7]) {
          c.beginPath();
          c.arc(p.x, p.y, r * 0.9 + age * 0.08 * factor, 0, tau);
          c.stroke();
        }
        c.restore();
      }
    }
    if (first) {
      const p = strike(first.stringRow!);
      const downPick = first.stroke ? first.stroke === 2 : first.id % 2 === 1;
      const offsetY = (cues.motion ? Math.min(1, cues.age(first) / 110) - 0.5 : 0) * (downPick ? r * 1.4 : -r * 1.4);
      c.save();
      c.translate(p.x, p.y + offsetY);
      c.beginPath();
      c.moveTo(0, downPick ? r * 1.15 : -r * 1.15);
      c.quadraticCurveTo(r * 1.05, downPick ? -r * 0.25 : r * 0.25, r * 0.72, downPick ? -r * 0.95 : r * 0.95);
      c.quadraticCurveTo(0, downPick ? -r * 1.22 : r * 1.22, -r * 0.72, downPick ? -r * 0.95 : r * 0.95);
      c.quadraticCurveTo(-r * 1.05, downPick ? -r * 0.25 : r * 0.25, 0, downPick ? r * 1.15 : -r * 1.15);
      c.closePath();
      c.fillStyle = "#933a20";
      c.strokeStyle = "#ffe6bd";
      c.lineWidth = 1.4;
      c.fill();
      c.stroke();
      c.restore();
    }
    const index = active.filter((n) => n.finger === 1 && n.fret);
    if (index.length > 1 && index.every((n) => n.fret === index[0].fret)) {
      const y = index.map((n) => pos(n).y);
      c.lineCap = "round";
      c.strokeStyle = "#a94f2e";
      c.lineWidth = r * 1.6;
      c.beginPath();
      c.moveTo(pos(index[0]).x, Math.min(...y));
      c.lineTo(pos(index[0]).x, Math.max(...y));
      c.stroke();
    }
  } else if (!cues.pro) {
    for (let lane = 0; lane < 4; lane++) {
      const n = active.find((n) => Math.min(3, n.stringRow!) === lane);
      if (width < 620 && !n) continue;
      const p = strike(n?.stringRow ?? lane);
      p.x += (lane - 1.5) * r * (width < 620 ? 1.4 : 1.06);
      const age = n ? cues.age(n) : 0;
      if (n && cues.motion && age < 360) {
        c.save();
        c.strokeStyle = gold;
        c.globalAlpha = 1 - age / 360;
        for (const factor of [1, 1.6]) {
          c.beginPath();
          c.arc(p.x, p.y, r + age * 0.08 * factor, 0, tau);
          c.stroke();
        }
        c.restore();
      }
      disc(c, p, r * 0.8, n ? "#ab4924" : "#321e17b3");
      textAt(c, p, "amip"[lane], r * 1.2);
    }
    // A shared index finger is evidence of a barré. Equal frets alone can be separate fingers.
    const index = active.filter((n) => n.finger === 1 && n.fret);
    if (index.length > 1 && index.every((n) => n.fret === index[0].fret)) {
      const y = index.map((n) => pos(n).y);
      c.lineCap = "round";
      c.strokeStyle = "#a94f2e";
      c.lineWidth = r * 1.6;
      c.beginPath();
      c.moveTo(pos(index[0]).x, Math.min(...y));
      c.lineTo(pos(index[0]).x, Math.max(...y));
      c.stroke();
    }
  }

  for (const n of next) {
    const prev = active.find((a) => a.stringRow === n.stringRow) ?? first;
    if (prev && (prev.stringRow !== n.stringRow || Math.abs(prev.fret! - n.fret!) > 2))
      trajectory(c, pos(prev), pos(n), cues, !!prev.legato);
    if (!cues.pro && cues.until < 200 && (frettedHorizontal || prev?.stringRow !== n.stringRow))
      glow(c, strike(n.stringRow!), r * 2.2, 1 - cues.until / 200);
    anticipate(
      c,
      pos(n),
      markRadius(pos(n)),
      cues,
      active.some((a) => a.stringRow === n.stringRow && a.fret === n.fret),
    );
  }
  for (const n of active) {
    const fret = n.fret!;
    const relFret = capo > 0 ? Math.max(0, fret - capo) : fret;
    const finger = !relFret
      ? 0
      : n.finger && n.finger > 0
        ? n.finger
        : !frettedHorizontal && !upright && fret <= 7
          ? Math.ceil(fret / 2)
          : null;
    const p = pos(n);
    c.save();
    c.translate(p.x, p.y);
    c.rotate(upright ? -1.26 : -0.075);
    const radius = markRadius(p);
    contact(
      c,
      { x: 0, y: 0 },
      radius,
      radius >= 5 ? String(finger ?? (frettedHorizontal ? relFret : "")) : "",
      cues.age(n),
      cues,
    );
    c.restore();
  }
  if (first && !cues.pro && width > 580) {
    const p = pos(first);
    c.save();
    c.translate(p.x, point(0, first.fret!).y - r * 3.65);
    c.rotate(upright ? -1.26 : -0.075);
    const note = pitchName(first.midi + transpose) + " · " + pitchClassLabel(timeline.strings[row]);
    c.fillStyle = ivory;
    c.beginPath();
    c.roundRect(-43, -12, 86, 24, 12);
    c.fill();
    textAt(c, { x: 0, y: 0 }, note, 14, "#793319");
    c.restore();
  }
}
