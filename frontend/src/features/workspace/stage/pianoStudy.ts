import { BLACK_PITCHES, pitchName } from "./stageAssets";
import { pianoRuns, glow, gold, textAt, type Brush, type Cues } from "./studyCues";
import type { TrackTimeline } from "./scoreTimeline";

// 52 naturals, with the accidental centred on the join between neighbours.
let naturals = 0;
const keys = Array.from({ length: 88 }, (_, i) => {
  const midi = 21 + i;
  const black = BLACK_PITCHES.has(midi % 12);
  const center = black ? naturals : naturals++ + 0.5;
  return { midi, black, center };
}).sort((a, b) => Number(a.black) - Number(b.black));

export function drawKeys(
  c: Brush,
  timeline: TrackTimeline,
  cues: Cues,
  transpose: number,
  width: number,
  height: number,
  grand: boolean,
) {
  // Pixel fractions measured at the rear and front edges of the photographed keys.
  const unit = grand ? width * 1326 / (1574 * 52) : width * 0.903 / 52;
  const back = height * (grand ? 0.649 : 0.5);
  const depth = grand ? height * 0.044 : height * 0.29;
  const left = width * (grand ? 130 / 1574 : 0.0485);
  const right = left + 52 * unit;
  const hits = new Map(cues.active.map((n) => [n.midi + transpose, n]));
  const coming = new Set(cues.next.map((n) => n.midi + transpose));
  const span = back * (grand ? 0.5 : 0.94) * (cues.pro ? 0.72 : 1);
  // Front edge runs from pixel 99 to 1483. The optical centre is off-axis.
  const project = (x: number, t: number) =>
    grand ? x + ((x - left) * 58 / 1326 - width * 31 / 1574) * t : x;
  const lead = cues.tick < 0 ? 0.42 : Math.max(0, 1 - cues.until / 320);
  const preview = (cues.pro ? 0.34 : 0.62) * lead * lead * (3 - 2 * lead);
  const target = (key: typeof keys[number]) => {
    const t = key.black ? 0.23 : 0.74;
    return { x: project(left + unit * key.center, t), y: back + depth * t };
  };

  if (!grand) {
    const cabinet = c.createLinearGradient(0, back - 40, 0, back + depth + 10);
    cabinet.addColorStop(0, "#594234");
    cabinet.addColorStop(0.14, "#221813");
    cabinet.addColorStop(1, "#130e0b");
    c.fillStyle = cabinet;
    c.beginPath();
    c.roundRect(left - 12, back - 42, right - left + 24, depth + 54, 9);
    c.fill();
  }
  if (!grand) {
    const lane = c.createLinearGradient(0, back - span, 0, back);
    lane.addColorStop(0, "#22171200");
    lane.addColorStop(0.32, "#261a16cc");
    lane.addColorStop(1, "#160f0dfc");
    c.fillStyle = lane;
    c.fillRect(left, back - span, right - left, span);
  }

  const pxPerMs = span / cues.horizon;
  for (const run of pianoRuns(cues.notes, cues.rate)) {
    const n = run[0];
    const key = keys.find(k => k.midi === n.midi + transpose);
    if (!key) continue;
    const release = (cues.tick - run[run.length - 1].endTick) / cues.rate;
    if (release >= 0) {
      if (cues.motion && release < 150 && !hits.has(key.midi)) glow(c, target(key), unit, 0.45 * (1 - release / 150));
      continue;
    }
    const start = Math.max(0, (n.startTick - cues.tick) / cues.rate);
    const travel = (ms: number) => Math.min(1, ms / cues.horizon);
    const near = travel(start);
    const far = travel(-release);
    if (far <= near) continue;
    const x = left + unit * key.center;
    const end = back - near * span;
    const length = (far - near) * span;
    // Narrow fast notes by their full duration, never by the shrinking
    // portion left on screen, so the sides stay steady during a strike.
    const duration = (n.endTick - n.startTick) / cues.rate;
    const slender = 0.58 + 0.42 * Math.min(1, duration / 360);
    const w = unit * (key.black ? 0.57 : 0.84) * (cues.pro ? 0.8 : 1) * slender;
    const amber = n.staffIndex > 0;
    const rim = amber ? "#ffedba" : "#ffd0a2";
    const body = amber ? "#b08251" : "#ba502c";
    // Vertical lanes keep repeated short notes on one axis.
    c.save();
    c.translate(x, end);
    c.scale(1 - near * 0.16, 1);
    c.globalAlpha = Math.min(1, (1 - near) * 5) * (cues.pro ? 0.7 : 0.95);
    const glass = c.createLinearGradient(-w / 2, 0, w / 2, 0);
    glass.addColorStop(0, rim);
    glass.addColorStop(0.09, body + "ed");
    glass.addColorStop(0.19, rim + "ce");
    glass.addColorStop(0.37, body + "df");
    glass.addColorStop(0.81, amber ? "#694329da" : "#862d1adb");
    glass.addColorStop(1, rim);
    // A translucent tapered reflection extends short strokes without
    // moving their bright leading edge or lengthening the key press.
    const tail = Math.min(span * (1 - far), Math.max(0, w * 3.8 - length));
    if (tail > 1) {
      const haze = c.createLinearGradient(0, -length, 0, -length - tail);
      haze.addColorStop(0, rim + "96");
      haze.addColorStop(0.45, body + "60");
      haze.addColorStop(1, rim + "00");
      c.fillStyle = haze;
      c.beginPath();
      c.moveTo(-w / 2, -length);
      c.lineTo(-w * 0.26, -length - tail);
      c.lineTo(w * 0.26, -length - tail);
      c.lineTo(w / 2, -length);
      c.fill();
    }
    c.beginPath();
    c.roundRect(-w / 2, -length, w, length, Math.min(length / 2, w * 0.32));
    c.shadowColor = "#20090490";
    c.shadowBlur = Math.min(6, w / 2);
    c.shadowOffsetY = 2;
    c.fillStyle = glass;
    c.fill();
    c.shadowColor = "transparent";
    c.strokeStyle = rim + "9c";
    c.lineWidth = 0.95;
    c.stroke();
    c.clip();
    for (let i = 0; i < run.length; i++) {
      const attack = run[i];
      const ms = (attack.startTick - cues.tick) / cues.rate;
      const remaining = (attack.endTick - cues.tick) / cues.rate;
      if (remaining <= 0 && i === run.length - 1) continue;
      const edge = -(Math.max(0, ms) - start) * pxPerMs;
      const size = Math.min(w * 1.65, (remaining - Math.max(0, ms)) * pxPerMs);
      if (size > 0) {
        const tip = c.createLinearGradient(0, edge - size, 0, edge);
        tip.addColorStop(0, rim + "00");
        tip.addColorStop(0.78, rim + (ms < 500 ? "ac" : "55"));
        tip.addColorStop(1, "#fffbe2");
        c.fillStyle = tip;
        c.fillRect(-w / 2, edge - size, w, size);
      }
      if (i && ms > 0) {
        // A dark notch and a bright edge travel together to the key.
        const gap = (attack.startTick - run[i - 1].endTick) / cues.rate;
        c.fillStyle = "#2c120ee0";
        c.fillRect(-w / 2, edge, w, Math.max(1.4, gap * pxPerMs));
        c.fillStyle = "#fff9da";
        c.fillRect(-w / 2, edge - 1.4, w, 1.4);
      }
      const finger = attack.finger;
      if (!cues.pro && finger !== undefined && finger >= 0 && finger < 5 && w > 10 && size > w)
        textAt(c, { x: 0, y: edge - w * 0.6 }, String(finger + 1), Math.min(15, w * 0.78), "#421f12");
    }
    c.restore();
  }

  for (const key of keys) {
    const { midi, black } = key;
    const x = left + unit * key.center;
    const w = unit * (black ? 0.63 : 1);
    const len = depth * (black ? 0.49 : 1);
    const note = hits.get(midi);
    const attack = note ? (cues.motion ? Math.min(1, cues.age(note) / 24) : 1) : 0;
    const sink = attack * Math.min(5, depth * 0.08);
    const y = back - (black ? depth * 0.1 : 0);
    const edge = y + len + sink;
    const approaching = !note && coming.has(midi) && preview > 0;
    if (grand && (note || approaching)) {
      // Keep the photographed ebony, ivory and bevels visible through the light.
      // On naturals the back of the key is narrower between adjacent accidentals.
      const inset = unit * 0.306;
      const l = x - w / 2,
        r = x + w / 2;
      const neckL = l + (BLACK_PITCHES.has((midi - 1) % 12) ? inset : 0);
      const neckR = r - (BLACK_PITCHES.has((midi + 1) % 12) ? inset : 0);
      const shoulder = back + depth * 0.63;
      const keyFront = back + depth * 1.33;
      c.save();
      c.beginPath();
      c.moveTo(neckL, back);
      c.lineTo(neckR, back);
      c.lineTo(project(neckR, 0.63), shoulder);
      if (!black) {
        c.lineTo(project(r, 0.63), shoulder);
        c.lineTo(project(r, 1), keyFront);
        c.lineTo(project(l, 1), keyFront);
        c.lineTo(project(l, 0.63), shoulder);
      }
      c.lineTo(project(neckL, 0.63), shoulder);
      c.closePath();
      c.clip();
      if (approaching) c.globalAlpha = preview;
      const lit = c.createLinearGradient(0, y, 0, edge);
      lit.addColorStop(0, "#d5763488");
      lit.addColorStop(0.55, "#ffba6375");
      lit.addColorStop(1, "#b44c2499");
      c.fillStyle = lit;
      c.fillRect(0, back, width, keyFront - back);
      c.fillStyle = note ? "#74381e88" : gold;
      c.fillRect(0, (black ? shoulder : back + depth) - 3 + sink, width, 1.4);
      c.restore();
    } else if (!grand) {
      const face = c.createLinearGradient(0, y, 0, edge);
      face.addColorStop(0, black ? "#110f0d" : "#bbab96");
      face.addColorStop(0.56, black ? "#342e29" : "#fffaf0");
      face.addColorStop(0.84, note ? "#e9ab76" : black ? "#0e0c0b" : "#f6eedf");
      face.addColorStop(1, note ? "#b45934" : black ? "#544439" : "#d4c3ae");
      c.fillStyle = face;
      c.fillRect(x - w / 2, y, w - 0.4, len + sink);
      c.fillStyle = black ? "#130d09" : "#b6a593";
      c.fillRect(x - w / 2, edge, w - 0.4, Math.max(0, depth * 0.11 - sink));
    }
    if (approaching) {
      const p = target(key);
      c.save();
      c.globalAlpha = preview;
      c.beginPath();
      c.rect(p.x - w * 0.45, y, w * 0.9, len);
      c.clip();
      glow(c, p, w * 1.35, 1);
      c.restore();
    }
    if (note) {
      const flash = cues.motion ? Math.max(0, 1 - cues.age(note) / 85) : 0;
      if (flash > 0) {
        c.fillStyle = "rgba(255,250,212," + flash + ")";
        c.fillRect(x - w * 0.42, back, w * 0.84, Math.min(3, depth * 0.12));
      }
      glow(c, { x, y: back }, unit * (1 + flash), cues.pro ? 0.4 : 0.8);
      const p = target(key);
      glow(c, p, unit * 1.25, cues.pro ? 0.4 : 0.78);
      if (!cues.pro && w >= 13)
        textAt(c, p, pitchName(midi), Math.min(12, w * 0.46), "#35190f");
    }
  }
  const pedal = timeline.pedals?.findLast((p) => p.tick <= cues.tick);
  if (grand && pedal?.down) {
    const p = { x: width / 2, y: height * 0.735 };
    glow(c, p, 26, 0.65);
    textAt(c, p, "Pedal", Math.max(11, Math.min(18, unit * 0.85)), gold);
  }
}
