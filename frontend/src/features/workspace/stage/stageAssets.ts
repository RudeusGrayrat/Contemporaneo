import type { Kind } from "../components/instrumentFamily";
import type { Point2D } from "./homography";

export const NOTE_ES = ["Do", "Do♯", "Re", "Re♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];
export const BLACK_PITCHES = new Set([1, 3, 6, 8, 10]);

// Paleta editorial de luteria (de cuerda grave a aguda)
export const STRING_PALETTE = [
  { main: "#8a2b38", core: "#b54958", light: "#ebb0b8", glow: "rgba(186, 70, 86, 0.42)", soft: "rgba(138, 43, 56, 0.14)" }, // Borgona / Sol
  { main: "#b85028", core: "#d97246", light: "#f4c2a6", glow: "rgba(217, 108, 62, 0.44)", soft: "rgba(184, 80, 40, 0.14)" }, // Terracota / Re
  { main: "#c48d36", core: "#e2b25c", light: "#f7e3b2", glow: "rgba(226, 178, 88, 0.44)", soft: "rgba(196, 141, 54, 0.14)" }, // Oro ambar / La
  { main: "#aa8c68", core: "#ccb290", light: "#f2e7d7", glow: "rgba(215, 190, 152, 0.42)", soft: "rgba(170, 140, 104, 0.14)" }, // Champagne / Mi
  { main: "#785340", core: "#a17962", light: "#dcc5b7", glow: "rgba(161, 121, 98, 0.36)", soft: "rgba(120, 83, 64, 0.14)" }, // Nogal
  { main: "#5e6e54", core: "#859678", light: "#cbd7c2", glow: "rgba(133, 150, 120, 0.36)", soft: "rgba(94, 110, 84, 0.14)" }, // Salvia
] as const;

export const WIND_KEY_TOKENS = ["T", "1", "2", "3", "4", "5", "6"] as const;
export const WIND_KEY_SHORT = ["P", "1", "2", "3", "1", "2", "3"] as const;

// Sistema Boehm real para flauta y clarinete (indice relativo a Do4=60 en flauta, Mi3=52 o Si4=71 en clarinete)
export const FLUTE_FINGERS = [
  "T123456C", "T123456c", "T123456", "T123456e", "T12345e", "T1234e",
  "T1236e", "T123e", "T123ge", "T12e", "T14e", "T1e", "1e", "e",
  "T23456", "T23456e", "T12345e", "T1234e", "T1236e", "T123e",
  "T123ge", "T12e", "T14e", "T1e", "1e", "e",
];
export const CLARINET_FINGERS = [
  "T123456E", "T123456F", "T123456f", "T123456", "T123456G", "T12345",
  "T1234", "T1235", "T123", "T123c", "T12", "T124", "T1", "T", "1", "", "g", "A", "RA",
];

export function getWindKeys(writtenMidi: number, isFlute: boolean): string {
  if (isFlute) return FLUTE_FINGERS[writtenMidi - 60] ?? "";
  if (writtenMidi >= 71 && writtenMidi <= 84) return "R" + (CLARINET_FINGERS[writtenMidi - 71] ?? "");
  return CLARINET_FINGERS[writtenMidi - 52] ?? "";
}

export function pitchName(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${NOTE_ES[pc]}${oct}`;
}

export function pitchClassLabel(midi: number): string {
  return NOTE_ES[((midi % 12) + 12) % 12];
}

export function isStringKind(kind: Kind): boolean {
  return (
    kind === "violin" ||
    kind === "viola" ||
    kind === "cello" ||
    kind === "guitar" ||
    kind === "electricGuitar" ||
    kind === "bass" ||
    kind === "electricBass"
  );
}

export function isWindKind(kind: Kind): boolean {
  return kind === "flute" || kind === "clarinet";
}

export const ASSET_URLS = {
  violin: "/instruments/violin-stage.webp",
  guitar: "/instruments/guitar-stage.webp",
  piano: "/instruments/piano-stage.webp",
  flute: "/instruments/flute-stage.webp",
  clarinet: "/instruments/clarinet-stage.webp",
  violinPerspective: "/instruments/violin-perspective-stage.webp",
  guitarPerspective: "/instruments/guitar-perspective-stage.webp",
} as const;

// Geometria optica medida sobre las fotografias frontales (.webp) en coordenadas normalizadas 0..1
export interface StringPhotoOptics {
  aspect: number; // width / height
  nutY: number;
  fbEndY: number;
  bridgeY: number;
  nutLeftX: number;
  nutRightX: number;
  bridgeLeftX: number;
  bridgeRightX: number;
}

export const VIOLIN_FRONT_OPTICS: StringPhotoOptics = {
  aspect: 341 / 920,
  nutY: 0.184,
  fbEndY: 0.604,
  bridgeY: 0.700,
  nutLeftX: 0.466,
  nutRightX: 0.531,
  bridgeLeftX: 0.436,
  bridgeRightX: 0.562,
};

export const GUITAR_FRONT_OPTICS: StringPhotoOptics = {
  aspect: 346 / 920,
  nutY: 0.182,
  fbEndY: 0.625,
  bridgeY: 0.855,
  nutLeftX: 0.448,
  nutRightX: 0.558,
  bridgeLeftX: 0.405,
  bridgeRightX: 0.600,
};

// Posiciones calibradas de llaves Boehm sobre la fotografia horizontal (0..1 de izquierda a derecha -> arriba a abajo al rotar 90°)
export const FLUTE_KEY_FRACS = [0.415, 0.456, 0.525, 0.562, 0.630, 0.672, 0.715] as const;
export const CLARINET_KEY_FRACS = [0.312, 0.376, 0.426, 0.463, 0.546, 0.584, 0.625] as const;

// Cuadrilatero de perspectiva [TL, TR, BR, BL] en coordenadas normalizadas 0..1 de la imagen 16:9
// Se calibrara con medicion exacta tras generar violin-perspective-stage.webp y guitar-perspective-stage.webp
export type PerspectiveOptics = {
  aspect: number;
  quad: [Point2D, Point2D, Point2D, Point2D]; // TL (izq primer plano), TR (der primer plano), BR (der ataque/puente), BL (izq ataque/puente)
  bowAnchor: Point2D;
};

export const DEFAULT_VIOLIN_PERSPECTIVE_OPTICS: PerspectiveOptics = {
  aspect: 1160 / 653,
  quad: [
    { x: 0.066, y: 0.972 }, // TL (Sol primer plano)
    { x: 0.114, y: 0.990 }, // TR (Mi primer plano)
    { x: 0.468, y: 0.470 }, // BR (Mi fin del diapason)
    { x: 0.420, y: 0.436 }, // BL (Sol fin del diapason)
  ],
  bowAnchor: { x: 0.505, y: 0.345 },
};

export const DEFAULT_GUITAR_PERSPECTIVE_OPTICS: PerspectiveOptics = {
  aspect: 1160 / 653,
  quad: [
    { x: 0.012, y: 0.872 }, // TL (6ta cuerda primer plano)
    { x: 0.065, y: 0.955 }, // TR (1ra cuerda primer plano)
    { x: 0.451, y: 0.534 }, // BR (1ra cuerda boca)
    { x: 0.398, y: 0.466 }, // BL (6ta cuerda boca)
  ],
  bowAnchor: { x: 0.545, y: 0.38 },
};

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

// A separate outer ring keeps repeated attacks visible over an active note.
export function drawNextRing(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.lineCap = "round";
  ctx.setLineDash([0.15, 2 * Math.PI * radius / Math.max(7, Math.round(radius * 1.45)) - 0.15]);
  ctx.strokeStyle = "#fff9ef";
  ctx.lineWidth = 3.8;
  ctx.stroke();
  ctx.strokeStyle = "#883819";
  ctx.lineWidth = 2.25;
  ctx.stroke();
  ctx.restore();
}
