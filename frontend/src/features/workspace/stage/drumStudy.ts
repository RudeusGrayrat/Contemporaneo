import type { TrackTimeline } from "./scoreTimeline";
import { tau, textAt, type Brush, type Cues } from "./studyCues";

export type DrumPiece =
  | "kick"
  | "snare"
  | "hihatClosed"
  | "hihatOpen"
  | "tomHigh"
  | "tomMid"
  | "tomFloor"
  | "crash"
  | "ride";

export const DRUM_LABELS: Record<DrumPiece, string> = {
  kick: "Bombo",
  snare: "Caja",
  hihatClosed: "Hi-Hat",
  hihatOpen: "Hi-Hat ab.",
  tomHigh: "Tom 1",
  tomMid: "Tom 2",
  tomFloor: "Tom piso",
  crash: "Crash",
  ride: "Ride",
};

export function drumPieceForMidi(midi: number): DrumPiece {
  if (midi === 35 || midi === 36) return "kick";
  if (midi === 37 || midi === 38 || midi === 39 || midi === 40) return "snare";
  if (midi === 42 || midi === 44) return "hihatClosed";
  if (midi === 46) return "hihatOpen";
  if (midi === 48 || midi === 50) return "tomHigh";
  if (midi === 45 || midi === 47) return "tomMid";
  if (midi === 41 || midi === 43) return "tomFloor";
  if (midi === 49 || midi === 52 || midi === 55 || midi === 57) return "crash";
  if (midi === 51 || midi === 53 || midi === 59) return "ride";
  return midi < 40 ? "kick" : midi < 47 ? "snare" : "crash";
}

type DrumZone = {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  side: "left" | "right" | "pedal";
  label: string;
};

// Normalized coordinates calibrated on frontend/public/workspace/drums.webp (1600x1207).
export const DRUM_ZONES: Record<DrumPiece, DrumZone> = {
  kick: { cx: 0.506, cy: 0.655, rx: 0.126, ry: 0.145, side: "pedal", label: "Bombo" },
  snare: { cx: 0.324, cy: 0.538, rx: 0.104, ry: 0.082, side: "left", label: "Caja" },
  hihatClosed: { cx: 0.118, cy: 0.39, rx: 0.106, ry: 0.064, side: "left", label: "Hi-Hat" },
  hihatOpen: { cx: 0.118, cy: 0.39, rx: 0.114, ry: 0.072, side: "left", label: "Hi-Hat abierto" },
  tomHigh: { cx: 0.395, cy: 0.268, rx: 0.078, ry: 0.068, side: "left", label: "Tom 1" },
  tomMid: { cx: 0.62, cy: 0.27, rx: 0.082, ry: 0.07, side: "right", label: "Tom 2" },
  tomFloor: { cx: 0.748, cy: 0.548, rx: 0.112, ry: 0.088, side: "right", label: "Tom piso" },
  crash: { cx: 0.25, cy: 0.088, rx: 0.12, ry: 0.07, side: "left", label: "Crash" },
  ride: { cx: 0.835, cy: 0.126, rx: 0.135, ry: 0.09, side: "right", label: "Ride" },
};

const KICK_PEDAL = { cx: 0.506, cy: 0.842, rx: 0.028, ry: 0.09 };

function drawStick(
  c: Brush,
  tipX: number,
  tipY: number,
  side: "left" | "right",
  scale: number,
  bounce: number,
) {
  const dir = side === "left" ? 1 : -1;
  const len = scale * 0.22;
  const angle = (side === "left" ? 0.58 : -0.58) - dir * bounce * 0.14;
  c.save();
  c.translate(tipX, tipY - bounce * scale * 0.022);
  c.rotate(angle);
  c.shadowColor = "rgba(32, 16, 8, 0.38)";
  c.shadowBlur = Math.max(3, scale * 0.008);
  c.shadowOffsetY = Math.max(2, scale * 0.004);

  const grad = c.createLinearGradient(0, -scale * 0.007, 0, scale * 0.007);
  grad.addColorStop(0, "#f5e3c1");
  grad.addColorStop(0.5, "#d8b07b");
  grad.addColorStop(1, "#a67746");
  c.strokeStyle = grad;
  c.lineWidth = Math.max(4, scale * 0.011);
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(dir * len, len * 0.42);
  c.stroke();

  c.fillStyle = "#fff5e0";
  c.beginPath();
  c.ellipse(0, 0, Math.max(3, scale * 0.008), Math.max(2.2, scale * 0.0055), 0, 0, tau);
  c.fill();
  c.restore();
}

function drawHitRings(
  c: Brush,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  progress: number,
  openCymbal: boolean,
) {
  const alpha = Math.max(0, 1 - progress);
  c.save();
  for (let i = 0; i < 3; i++) {
    const wave = Math.min(1, progress * 1.15 + i * 0.22);
    const scale = 0.28 + wave * (openCymbal ? 0.92 : 0.72);
    const ringAlpha = alpha * (1 - i * 0.28) * (openCymbal ? 0.95 : 0.85);
    c.beginPath();
    c.ellipse(cx, cy, rx * scale, ry * scale, 0, 0, tau);
    c.strokeStyle = i === 0 ? `rgba(255, 240, 210, ${ringAlpha})` : `rgba(205, 98, 48, ${ringAlpha})`;
    c.lineWidth = Math.max(1.8, (3.8 - i * 0.9));
    c.stroke();
  }
  const glow = c.createRadialGradient(cx, cy, rx * 0.06, cx, cy, Math.max(rx, ry) * 0.92);
  glow.addColorStop(0, `rgba(255, 224, 166, ${alpha * 0.52})`);
  glow.addColorStop(0.55, `rgba(208, 102, 46, ${alpha * 0.22})`);
  glow.addColorStop(1, "rgba(208, 102, 46, 0)");
  c.fillStyle = glow;
  c.beginPath();
  c.ellipse(cx, cy, rx * 1.02, ry * 1.02, 0, 0, tau);
  c.fill();
  c.restore();
}

export function drawDrums(
  c: Brush,
  _timeline: TrackTimeline,
  cues: Cues,
  width: number,
  height: number,
) {
  const activePieces = new Map<DrumPiece, number>();
  for (const n of cues.active) {
    const piece = drumPieceForMidi(n.midi);
    const age = cues.motion ? cues.age(n) : 40;
    const prev = activePieces.get(piece);
    if (prev === undefined || age < prev) activePieces.set(piece, age);
  }

  // Anticipation halos in beginner mode
  if (!cues.pro && cues.next.length > 0 && cues.until < 320) {
    const anticipation = Math.max(0, 1 - cues.until / 320);
    const seen = new Set<DrumPiece>();
    for (const n of cues.next) {
      const piece = drumPieceForMidi(n.midi);
      if (seen.has(piece) || activePieces.has(piece)) continue;
      seen.add(piece);
      const z = DRUM_ZONES[piece];
      c.save();
      c.beginPath();
      c.ellipse(z.cx * width, z.cy * height, z.rx * width * 0.92, z.ry * height * 0.92, 0, 0, tau);
      c.setLineDash([6, 6]);
      c.strokeStyle = `rgba(214, 152, 74, ${0.32 + anticipation * 0.55})`;
      c.lineWidth = 2.4;
      c.stroke();
      c.restore();
    }
  }

  let latestLeft: { piece: DrumPiece; age: number } | null = null;
  let latestRight: { piece: DrumPiece; age: number } | null = null;

  activePieces.forEach((age, piece) => {
    const z = DRUM_ZONES[piece];
    const duration = piece === "crash" || piece === "ride" || piece === "hihatOpen" ? 420 : 260;
    const progress = Math.max(0, Math.min(1, age / duration));
    if (progress < 1) {
      drawHitRings(
        c,
        z.cx * width,
        z.cy * height,
        z.rx * width,
        z.ry * height,
        progress,
        piece === "crash" || piece === "ride" || piece === "hihatOpen",
      );
      if (piece === "kick") {
        c.save();
        const pa = 1 - progress;
        c.beginPath();
        c.ellipse(
          KICK_PEDAL.cx * width,
          KICK_PEDAL.cy * height,
          KICK_PEDAL.rx * width * 1.45,
          KICK_PEDAL.ry * height * 1.08,
          0,
          0,
          tau,
        );
        c.strokeStyle = `rgba(245, 198, 122, ${pa * 0.9})`;
        c.lineWidth = 3;
        c.stroke();
        c.restore();
      }
    }

    if (z.side === "left" && (!latestLeft || age < latestLeft.age)) {
      latestLeft = { piece, age };
    } else if (z.side === "right" && (!latestRight || age < latestRight.age)) {
      latestRight = { piece, age };
    }

    if (!cues.pro && progress < 0.9) {
      const labelY = piece === "crash" || piece === "ride"
        ? z.cy * height + z.ry * height * 1.15
        : z.cy * height - z.ry * height * 0.1;
      textAt(c, { x: z.cx * width, y: labelY }, z.label, Math.max(11, Math.min(16, width * 0.015)), "#793319");
    }
  });

  // Render drumsticks resting subtly over snare/floor tom or striking the active pieces
  const scale = Math.min(width, height * 1.25);
  const leftHit = latestLeft as { piece: DrumPiece; age: number } | null;
  const rightHit = latestRight as { piece: DrumPiece; age: number } | null;
  const leftTarget = leftHit ? DRUM_ZONES[leftHit.piece] : DRUM_ZONES.snare;
  const rightTarget = rightHit ? DRUM_ZONES[rightHit.piece] : DRUM_ZONES.tomFloor;
  const leftBounce = leftHit ? Math.min(1, leftHit.age / 130) : 0.65;
  const rightBounce = rightHit ? Math.min(1, rightHit.age / 130) : 0.65;
  drawStick(c, leftTarget.cx * width, leftTarget.cy * height, "left", scale, leftBounce);
  drawStick(c, rightTarget.cx * width, rightTarget.cy * height, "right", scale, rightBounce);
}
