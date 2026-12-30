import { anticipate, contact, disc, glow, textAt, trajectory, type Brush, type Cues } from "./studyCues";
import { getWindKeys, WIND_KEY_SHORT, WIND_KEY_TOKENS } from "./stageAssets";

export function drawWind(c: Brush, cues: Cues, flute: boolean, w: number, h: number, transpose: number) {
  const current = cues.active[0],
    next = cues.next[0];
  const keys = current ? getWindKeys(current.writtenMidi + transpose, flute) : "";
  const future = next ? getWindKeys(next.writtenMidi + transpose, flute) : "";
  const holes = flute
    ? [0.421, 0.457, 0.494, 0.53, 0.608, 0.636, 0.67]
    : [0.339, 0.381, 0.416, 0.475, 0.544, 0.583, 0.623];
  const tokens = flute
    ? [...WIND_KEY_TOKENS, "e", "C", "c", "g"]
    : [...WIND_KEY_TOKENS, "R", "A", "E", "F", "f", "G", "c", "g"];
  const fractions = flute
    ? [...holes, 0.71, 0.925, 0.89, 0.56]
    : [...holes, 0.291, 0.356, 0.82, 0.799, 0.773, 0.744, 0.67, 0.49];
  const r = Math.max(8, Math.min(20, w * 0.016));
  const positions = fractions.map((f, i) => ({ x: w * f, y: h * (i === 0 ? 0.74 : i > 6 ? 0.31 : 0.515) }));
  const from = tokens.findIndex((key) => keys.includes(key) && !future.includes(key));
  const to = tokens.findIndex((key) => !keys.includes(key) && future.includes(key));
  if (from >= 0 && to >= 0 && Math.abs(from - to) > 1)
    trajectory(c, positions[from], positions[to], cues, !!current.legato);
  tokens.forEach((key, i) => {
    const p = positions[i];
    const down = keys.includes(key);
    if (down) {
      const age = cues.age(current);
      const depth = cues.motion ? Math.min(1, age / 28) : 1;
      glow(c, p, r * 2, cues.intensity(current));
      disc(c, p, r + 3 - depth * 2, "#ac8352");
      contact(c, p, r - depth, WIND_KEY_SHORT[i] ?? key, age, cues);
    }
    if (future.includes(key)) anticipate(c, p, r, cues, down);
  });
  const mouth = { x: w * (flute ? 0.113 : 0.036), y: h * 0.49 };
  if (!cues.pro && cues.until < 200) glow(c, mouth, 28, 1 - cues.until / 200);
  if (!current) return;
  const power = cues.intensity(current);
  const phase = cues.motion ? cues.tick / 380 : 0;
  const gradient = c.createLinearGradient(mouth.x, mouth.y, mouth.x + w * 0.17, mouth.y - h);
  gradient.addColorStop(0, "#ffd794cc");
  gradient.addColorStop(0.45, "#c48b4277");
  gradient.addColorStop(1, "#edbc7800");
  c.strokeStyle = gradient;
  for (let i = 0; i < 9; i++) {
    c.lineWidth = i === 4 ? 2 : 0.75;
    c.beginPath();
    c.moveTo(mouth.x, mouth.y);
    const bend = h * power * (1.4 + 0.4 * Math.sin(phase + i * 0.16));
    c.bezierCurveTo(
      mouth.x + w * 0.03,
      mouth.y - bend,
      mouth.x + w * 0.12,
      mouth.y - h * 0.2 - i * 3,
      mouth.x + w * 0.25,
      mouth.y - h * 1.5,
    );
    c.stroke();
  }
  if (!flute && keys.includes("R") && !cues.pro) textAt(c, { x: w * 0.29, y: h * 0.12 }, "R", r);
}
