import {
  isActiveNote,
  nextAttack,
  queryNotesInTickWindow,
  type TimelineNote,
  type TrackTimeline,
} from "./scoreTimeline";

export const copper = "#933a20";
export const gold = "#ffda8c";
export const ivory = "#fff8e9";
export const tau = Math.PI * 2;
export type Point = { x: number; y: number };
export type Brush = CanvasRenderingContext2D;

// The timeline already merges tied notes. Only group consecutive attacks
// on the same key and staff. Preserve their exact ticks and any rests.
export function pianoRuns(notes: TimelineNote[], rate: number) {
  const runs: TimelineNote[][] = [];
  const lanes = new Map<number, TimelineNote[]>();
  for (const note of notes) {
    const lane = lanes.get(note.midi);
    const last = lane?.at(-1);
    if (lane && last && last.staffIndex === note.staffIndex &&
        note.startTick > last.startTick && note.startTick - last.startTick <= rate * 320 &&
        Math.abs(note.startTick - last.endTick) <= rate * 65) {
      lane.push(note);
    } else {
      const run = [note];
      lanes.set(note.midi, run);
      runs.push(run);
    }
  }
  return runs;
}

export function cuesForFrame(
  timeline: TrackTimeline,
  tick: number,
  rate: number,
  pro: boolean,
  motion: boolean,
) {
  const piano = timeline.kind === "piano";
  const horizon = piano ? (pro ? 1500 : 3000) : 800;
  const notes = queryNotesInTickWindow(timeline, tick, rate * horizon, piano && motion ? rate * 150 : 0);
  const active = notes.filter((n) => isActiveNote(n, tick));
  const upcoming = nextAttack(notes, tick);
  const until = tick < 0 ? 800 : upcoming.length ? (upcoming[0].startTick - tick) / rate : Infinity;
  return {
    horizon,
    notes,
    active,
    next: until <= 800 && (tick >= 0 || upcoming[0]?.startTick === 0) ? upcoming : [],
    until,
    tick,
    rate,
    pro,
    motion,
    age: (n: TimelineNote) => Math.max(0, (tick - n.startTick) / rate),
    intensity: (n: TimelineNote) => 0.32 + (0.68 * (n.dynamic ?? 4)) / 7,
  };
}
export type Cues = ReturnType<typeof cuesForFrame>;

export function disc(c: Brush, p: Point, radius: number, color: string | CanvasGradient) {
  c.beginPath();
  c.arc(p.x, p.y, radius, 0, tau);
  c.fillStyle = color;
  c.fill();
}

export function glow(c: Brush, p: Point, radius: number, strength = 1) {
  if (radius <= 0) return;
  const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
  g.addColorStop(0, "rgba(255,243,185," + strength + ")");
  g.addColorStop(0.34, "rgba(255,193,89," + strength * 0.6 + ")");
  g.addColorStop(1, "rgba(255,168,59,0)");
  disc(c, p, radius, g);
}

export function textAt(c: Brush, p: Point, text: string, size: number, color = ivory) {
  c.textBaseline = "middle";
  c.textAlign = "center";
  c.font = "600 " + size + "px Georgia,serif";
  c.fillStyle = color;
  c.fillText(text, p.x, p.y);
}

export function contact(c: Brush, p: Point, r: number, label: string, age: number, cues: Cues) {
  c.save();
  c.translate(p.x, p.y);
  const radius = cues.pro ? 4 : r;
  if (cues.motion && age < 150) glow(c, { x: 0, y: 0 }, radius * 3, 1 - age / 150);
  const enamel = c.createLinearGradient(0, -radius, 0, radius);
  enamel.addColorStop(0, "#ce7547");
  enamel.addColorStop(0.6, copper);
  enamel.addColorStop(1, "#692614");
  disc(c, { x: 0, y: 0 }, radius, enamel);
  c.lineWidth = 1.4;
  c.strokeStyle = "#ffe2b5";
  c.stroke();
  if (!cues.pro && label) textAt(c, { x: 0, y: 1 }, label, Math.max(8, r * 1.22));
  c.restore();
}

// Both states receive the same position, including chords, repeats and open strings.
export function anticipate(c: Brush, p: Point, r: number, cues: Cues, repeat = false) {
  if (cues.pro) {
    disc(c, { x: p.x, y: p.y - (repeat ? 7 : 0) }, 3.3, gold);
    c.strokeStyle = "#633310";
    c.lineWidth = 1;
    c.stroke();
    return;
  }
  c.save();
  const radius = r + (repeat ? 5 : 2);
  c.lineCap = "round";
  c.shadowColor = "#461903";
  c.shadowBlur = 3;
  c.strokeStyle = gold;
  c.lineWidth = radius < 9 ? 1.4 : 2.3;
  c.setLineDash([(radius * tau) / 32, (radius * tau * 3) / 32]);
  c.beginPath();
  c.arc(p.x, p.y, radius, -tau / 4, tau * 0.75);
  c.stroke();
  c.setLineDash([]);
  c.beginPath();
  c.arc(p.x, p.y, radius + (radius < 9 ? 1.5 : 2.5), -tau / 4, tau * (0.75 - cues.until / 800));
  c.strokeStyle = "#e28151";
  c.stroke();
  c.restore();
}

export function trajectory(c: Brush, a: Point, b: Point, cues: Cues, legato: boolean) {
  if (cues.pro || Math.hypot(a.x - b.x, a.y - b.y) < 12) return;
  const height = Math.min(95, Math.max(48, Math.abs(a.x - b.x) * 0.42));
  const x = (a.x + b.x) / 2,
    y = Math.min(a.y, b.y) - height;
  c.save();
  c.strokeStyle = "#ffda8c";
  c.shadowColor = "#512003";
  c.shadowBlur = 3;
  c.lineWidth = 1.8;
  if (!legato) c.setLineDash([3, 5]);
  c.beginPath();
  c.moveTo(a.x, a.y);
  c.quadraticCurveTo(x, y, b.x, b.y);
  c.stroke();
  if (cues.motion) {
    const t = 1 - cues.until / 800,
      u = 1 - t;
    const spark = {
      x: u * u * a.x + 2 * t * u * x + t * t * b.x,
      y: u * u * a.y + 2 * t * u * y + t * t * b.y,
    };
    glow(c, spark, 14);
    disc(c, spark, 2.5, ivory);
  }
  c.restore();
}
