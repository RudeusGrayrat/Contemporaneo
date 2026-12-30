import { BLACK_PITCHES } from "./stageAssets";
import { anticipate, copper, glow, gold, textAt, type Brush, type Cues } from "./studyCues";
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
  const unit = (width * 0.903) / 52;
  const back = height * (grand ? 0.665 : 0.5);
  const depth = grand ? height * 0.04 : height * 0.29;
  const left = width * 0.0485;
  const right = left + 52 * unit;
  const hits = new Map(cues.active.map((n) => [n.midi + transpose, n]));
  const coming = new Set(cues.next.map((n) => n.midi + transpose));
  const span = Math.max(88, back * 0.49);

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
  if (!cues.pro) {
    for (const n of cues.notes) {
      if (n.endTick <= cues.tick) continue;
      const key = keys.find((k) => k.midi === n.midi + transpose);
      if (!key) continue;
      const w = unit * (key.black ? 0.59 : 0.91);
      const x = left + unit * key.center;
      const end = back - (Math.max(0, n.startTick - cues.tick) / cues.rate / 2400) * span;
      const start = Math.max(back - span, back - ((n.endTick - cues.tick) / cues.rate / 2400) * span);
      if (end <= start) continue;
      const leftHand = n.staffIndex > 0;
      const ink = leftHand ? "#624433" : copper;
      const sheen = leftHand ? "#ead5ae" : "#ffbb88";
      // The two edges stay on the key and each note keeps its actual duration.
      // A fine transverse highlight separates re-attacks without a pill-shaped gap.
      const ribbon = c.createLinearGradient(0, back - span, 0, back);
      ribbon.addColorStop(0, ink + "00");
      ribbon.addColorStop(0.28, ink + "57");
      ribbon.addColorStop(0.73, ink + "91");
      ribbon.addColorStop(1, leftHand ? "#d2af83c9" : "#ed925ccf");
      c.fillStyle = ribbon;
      c.fillRect(x - w / 2, start, w, end - start);
      const highlight = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
      highlight.addColorStop(0, sheen + "bf");
      highlight.addColorStop(0.15, sheen + "35");
      highlight.addColorStop(0.7, sheen + "05");
      highlight.addColorStop(1, sheen + "85");
      c.save();
      c.globalAlpha = Math.max(0, (end - back + span) / span);
      c.fillStyle = highlight;
      c.fillRect(x - w / 2, start, w, end - start);
      c.fillStyle = sheen + "9a";
      c.fillRect(x - w / 2, end - 1, w, 1);
      if (n.finger !== undefined && n.finger >= 0 && n.finger < 5 && w > 9 && end - start > w * 0.8)
        textAt(c, { x, y: end - w * 0.55 }, String(n.finger + 1), Math.min(15, w * 0.84));
      c.restore();
    }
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
    if (grand && note) {
      // Keep the photographed ebony, ivory and bevels visible through the light.
      // On naturals the back of the key is narrower between adjacent accidentals.
      const inset = unit * 0.306;
      const l = x - w / 2,
        r = x + w / 2;
      const neckL = l + (BLACK_PITCHES.has((midi - 1) % 12) ? inset : 0);
      const neckR = r - (BLACK_PITCHES.has((midi + 1) % 12) ? inset : 0);
      const blackTop = height * (grand ? 0.625 : 0.73);
      const shoulder = height * (grand ? 0.665 : 0.778);
      const keyFront = height * (grand ? 0.705 : 0.825);
      c.save();
      c.beginPath();
      if (black) c.rect(l, blackTop, w, height * (grand ? 0.045 : 0.048));
      else {
        c.moveTo(neckL, back);
        c.lineTo(neckR, back);
        c.lineTo(neckR, shoulder);
        c.lineTo(r, shoulder);
        c.lineTo(r, keyFront);
        c.lineTo(l, keyFront);
        c.lineTo(l, shoulder);
        c.lineTo(neckL, shoulder);
        c.closePath();
      }
      c.clip();
      const lit = c.createLinearGradient(0, y, 0, edge);
      lit.addColorStop(0, "#d5763488");
      lit.addColorStop(0.55, "#ffba6375");
      lit.addColorStop(1, "#b44c2499");
      c.fillStyle = lit;
      c.fillRect(l, blackTop, w, height * (grand ? 0.08 : 0.1));
      c.fillStyle = "#74381e88";
      c.fillRect(l, (black ? (grand ? 0.66 : 0.762) : (grand ? 0.69 : 0.797)) * height + sink, w, 1.4);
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
    if (note) {
      glow(c, { x, y: y + len * 0.56 }, unit * 1.3, 0.76);
      if (grand) {
        const hammer = height * 0.579;

        glow(c, { x, y: hammer - 9 }, unit * 1.34, cues.intensity(note));
        c.strokeStyle = "#ffd18caa";
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(x, hammer);
        c.quadraticCurveTo(
          x - width * 0.05 + (cues.motion ? Math.sin(cues.tick * 0.05) * 1.8 : 0),
          hammer - height * 0.09,
          x * 0.82,
          hammer - height * (0.24 - (0.18 * x) / width),
        );
        c.stroke();
      }
    }
    if (midi === 60 && !cues.pro && w > 8)
      textAt(c, { x, y: edge - 7 }, "Do4", Math.min(11, w * 0.49), "#4a2c22");
  }
  for (const k of keys)
    if (coming.has(k.midi)) {
      anticipate(
        c,
        { x: left + unit * k.center, y: back + depth * (k.black ? 0.21 : 0.68) },
        Math.min(11, unit * 0.38),
        cues,
      );
    }
  const pedal = timeline.pedals?.findLast((p) => p.tick <= cues.tick);
  if (grand && pedal?.down) {
    const p = { x: width / 2, y: height * 0.93 };
    glow(c, p, 26, 0.65);
    textAt(c, p, "Ped.", Math.max(11, Math.min(18, unit * 0.85)), gold);
  }
}
