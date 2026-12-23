"use client";

import {
  memo,
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import GraphicEqRoundedIcon from "@mui/icons-material/GraphicEqRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import type {
  ActiveVisualNote as Note,
  PlayerSnapshot,
  PlayerTrack as Track,
} from "../player/AlphaTabPlayerController";
import styles from "./guide.module.css";

const names = [
  "Do",
  "Do♯",
  "Re",
  "Re♯",
  "Mi",
  "Fa",
  "Fa♯",
  "Sol",
  "Sol♯",
  "La",
  "La♯",
  "Si",
];
const pitch = (n: number) => names[n % 12] + (Math.floor(n / 12) - 1);
const clean = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const stringSets = {
  guitar: [64, 59, 55, 50, 45, 40],
  bass: [43, 38, 33, 28],
  violin: [76, 69, 62, 55],
  viola: [69, 62, 55, 48],
  cello: [57, 50, 43, 36],
};
const captions = {
  piano: "Piano",
  guitar: "Guitarra",
  violin: "Violín",
  viola: "Viola",
  cello: "Violonchelo",
  bass: "Bajo",
  flute: "Flauta",
  clarinet: "Clarinete",
  notes: "Notas",
};
type Kind = keyof typeof captions;
function family(track: Track): Kind {
  const n = clean(track.name);
  if (/violonchelo|cello/.test(n)) return "cello";
  if (/violin/.test(n)) return "violin";
  if (/viola/.test(n)) return "viola";
  if (/clarinet/.test(n)) return "clarinet";
  if (/flauta dulce|recorder|piccolo|flautin/.test(n)) return "notes";
  if (/flute|flauta/.test(n)) return "flute";
  if (/guitar|guitarra/.test(n)) return "guitar";
  if (/piano|teclado/.test(n)) return "piano";
  const p = track.program;
  if (p <= 7) return "piano";
  if (p >= 24 && p <= 31) return "guitar";
  if (p >= 32 && p <= 39) return "bass";
  return (
    (
      {
        40: "violin",
        41: "viola",
        42: "cello",
        71: "clarinet",
        73: "flute",
      } as Record<number, Kind>
    )[p] ?? "notes"
  );
}

function Keyboard({
  track,
  notes,
  shift,
}: {
  track: Track;
  notes: Note[];
  shift: number;
}) {
  const [low, high] = track.range ?? [48, 76];
  const first = Math.max(21, Math.floor((low + shift) / 12) * 12);
  const last = Math.min(
    108,
    Math.max(first + 23, Math.ceil((high + shift + 1) / 12) * 12 - 1),
  );
  const whites = Array.from(
    { length: last - first + 1 },
    (_, i) => first + i,
  ).filter((n) => !names[n % 12].includes("♯"));
  const active = new Set(notes.map((n) => n.midi));
  return (
    <div className={styles.piano}>
      {whites.map((n) => (
        <div key={n} className={styles.keySlot}>
          <div className={styles.white} data-lit={active.has(n)} data-midi={n}>
            {whites.length <= 17 || n % 12 === 0 ? (
              <span>{n % 12 === 0 ? pitch(n) : names[n % 12]}</span>
            ) : null}
          </div>
          {n < last && names[(n + 1) % 12].includes("♯") && (
            <div
              className={styles.black}
              data-lit={active.has(n + 1)}
              data-midi={n + 1}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function stringsFor(kind: keyof typeof stringSets, track: Track) {
  return (kind === "guitar" || kind === "bass") &&
    family(track) === kind &&
    track.tuning.length >= 4 &&
    track.tuning.length <= 8
    ? track.tuning
    : stringSets[kind];
}
function Strings({
  track,
  notes,
  kind,
}: {
  track: Track;
  notes: Note[];
  kind: keyof typeof stringSets;
}) {
  const id = useId().replace(/:/g, "");
  const strings = stringsFor(kind, track);
  const fretted = kind === "guitar" || kind === "bass";
  const exact = fretted && family(track) === kind;
  const used = new Set<number>();
  const hits = [...notes]
    .sort(
      (a, b) =>
        Number(!!b.guitarString) - Number(!!a.guitarString) || b.midi - a.midi,
    )
    .map((n) => {
      const specified = exact && n.guitarString !== null && n.fret !== null;
      const row = specified
        ? n.guitarString! - 1
        : strings.findIndex(
            (base, i) => !used.has(i) && n.midi >= base && n.midi - base <= 24,
          );
      if (row < 0 || row >= strings.length || used.has(row)) return null;
      used.add(row);
      return {
        row,
        fret: specified ? n.fret! : n.midi - strings[row],
        n,
        specified,
      };
    });
  const count = Math.max(fretted ? 12 : 7, ...hits.map((h) => h?.fret ?? 0));
  const pos = (step: number) =>
    92 + (450 * (1 - Math.pow(2, -step / 12))) / (1 - Math.pow(2, -count / 12));
  const y = (row: number) => 45 + (row * 110) / (strings.length - 1);
  return (
    <>
      <svg
        viewBox="0 0 620 200"
        className={styles.diagram}
        role="img"
        aria-label={
          captions[kind] +
          " · " +
          (fretted ? "cuerdas y trastes" : "diapasón sin trastes")
        }
      >
        <defs>
          <linearGradient id={id + "wood"} x2="0" y2="1">
            <stop stopColor="#6d3018" />
            <stop offset=".26" stopColor="#c27137" />
            <stop offset=".62" stopColor="#8e3e1d" />
            <stop offset="1" stopColor="#4c1f0e" />
          </linearGradient>
          <linearGradient id={id + "neck"} x2="0" y2="1">
            <stop stopColor="#211713" />
            <stop offset=".42" stopColor={fretted ? "#69432f" : "#493933"} />
            <stop offset=".89" stopColor="#2b201c" />
            <stop offset="1" stopColor="#120b08" />
          </linearGradient>
        </defs>
        <path
          d="M515 12 Q548 29 564 16 Q596 -4 619 15 V185 Q590 204 560 183 Q539 173 515 189Z"
          fill={"url(#" + id + "wood)"}
          stroke="#7c371a"
          strokeWidth="3"
        />
        <path
          d="M58 27 L568 20 V180 L58 173Z"
          fill={"url(#" + id + "neck)"}
          stroke="#402619"
          strokeWidth="3"
        />
        <rect x="88" y="27" width="6" height="146" rx="2" fill="#ebd4b2" />
        {Array.from({ length: count }, (_, idx) => {
          const i = idx + 1;
          return (
            <g key={i}>
              {fretted && (
                <path
                  d={"M" + pos(i) + " 26v148"}
                  stroke="#cab7a4"
                  strokeWidth="2.5"
                />
              )}
              {fretted && [3, 5, 7, 9, 12, 15, 17, 19, 21].includes(i) && (
                <circle
                  cx={pos(i - 0.5)}
                  cy="100"
                  r="4"
                  fill="#dcc8a5"
                  opacity=".7"
                />
              )}
              {(count <= 14 || i % 2 === 0) && (
                <text
                  textAnchor="middle"
                  x={pos(i - (fretted ? 0.5 : 0))}
                  y="195"
                  fontSize="15"
                  fill="#715446"
                >
                  {i}
                </text>
              )}
            </g>
          );
        })}
        <text x="74" y="195" textAnchor="middle" fontSize="15" fill="#715446">
          0
        </text>
        {strings.map((m, i) => {
          const hit = hits.find((h) => h?.row === i);
          const cx = hit?.fret ? pos(hit.fret - (fretted ? 0.22 : 0)) : 73;
          return (
            <g key={i} transform={"translate(0 " + y(i) + ")"}>
              <text
                x="50"
                y="5"
                textAnchor="end"
                fill="#4c352b"
                fontWeight="600"
                fontSize="16"
              >
                {names[m % 12]}
              </text>
              <path
                d="M60 2 H611"
                stroke="#140905"
                strokeWidth={2 + i * 0.4}
                opacity=".6"
              />
              <path
                key={hit?.n.attack ?? -1}
                className={hit ? styles.vibrate : ""}
                d="M60 0 H611"
                stroke={hit ? "#ffb574" : "#ddcdb4"}
                strokeWidth={(hit ? 2.8 : 1.4) + i * 0.38}
              />
              {hit && (
                <g
                  key={"note" + hit.n.attack}
                  transform={"translate(" + cx + " 0)"}
                  data-midi={hit.n.midi}
                  data-lit="true"
                >
                  <circle
                    className={styles.marker}
                    r="12"
                    fill="#c04c18"
                    stroke="#fff0c7"
                    strokeWidth="2.5"
                  />
                  <circle r="4" fill="#fff4d9" />
                </g>
              )}
            </g>
          );
        })}
      </svg>
      <div className={styles.caption}>
        {!notes.length
          ? fretted
            ? "0 = al aire · Los números indican el traste"
            : "0 = al aire · Distancia en semitonos desde la cejilla"
          : hits
              .map((h) =>
                !h
                  ? "Fuera de la guía"
                  : (fretted
                      ? h.row + 1 + "ª cuerda"
                      : "Cuerda " + names[strings[h.row] % 12]) +
                    " · " +
                    (!h.fret
                      ? "al aire"
                      : fretted
                        ? "traste " + h.fret
                        : "+" +
                          h.fret +
                          (h.fret === 1 ? " semitono" : " semitonos")),
              )
              .join("  /  ")}
      </div>
      <small>
        {fretted && hits.length && hits.every((h) => h?.specified)
          ? "Posición del archivo"
          : fretted
            ? "Posición sugerida"
            : "Posición sugerida · Sin trastes"}
      </small>
    </>
  );
}

// Boehm system. T = thumb, 123 = left, 456 = right. Auxiliary keys are named separately.
// https://www.wfg.woodwind.org/flute/fl_bas_1.html and /clarinet/cl_bas_1.html
const flute = [
  "T123456C",
  "T123456c",
  "T123456",
  "T123456e",
  "T12345e",
  "T1234e",
  "T1236e",
  "T123e",
  "T123ge",
  "T12e",
  "T14e",
  "T1e",
  "1e",
  "e",
  "T23456",
  "T23456e",
  "T12345e",
  "T1234e",
  "T1236e",
  "T123e",
  "T123ge",
  "T12e",
  "T14e",
  "T1e",
  "1e",
  "e",
];
const clarinet = [
  "T123456E",
  "T123456F",
  "T123456f",
  "T123456",
  "T123456G",
  "T12345",
  "T1234",
  "T1235",
  "T123",
  "T123c",
  "T12",
  "T124",
  "T1",
  "T",
  "1",
  "",
  "g",
  "A",
  "RA",
];
function windFingers(n: number, fl: boolean) {
  if (fl) return flute[n - 60];
  if (n >= 71 && n <= 84) return "R" + clarinet[n - 71];
  return clarinet[n - 52];
}
const aux: Record<string, string> = {
  C: "Do",
  c: "Do♯",
  e: "Mi♭",
  g: "Sol♯",
  R: "Registro",
  A: "La",
  E: "Mi",
  F: "Fa",
  f: "Fa♯",
  G: "Sol♯",
};
function Winds({ notes, fl }: { notes: Note[]; fl: boolean }) {
  const id = useId().replace(/:/g, "");
  const note = notes.length === 1 ? notes[0] : null;
  const keys = note ? windFingers(note.writtenMidi, fl) : undefined;
  const extra = keys?.replace(/[T1-6]/g, "") || "";
  const metal = "url(#" + id + "metal)";
  const positions = [91, 155, 213, 271, 369, 427, 485];
  return (
    <>
      <svg
        viewBox="0 0 620 200"
        className={styles.diagram}
        role="img"
        aria-label={
          (fl ? "Flauta travesera" : "Clarinete") + " · Digitación por mano"
        }
      >
        <defs>
          <linearGradient id={id + "metal"} x2="0" y2="1">
            <stop stopColor="#6e6460" />
            <stop offset=".17" stopColor="#ddd3c7" />
            <stop offset=".32" stopColor="#fffcf4" />
            <stop offset=".56" stopColor="#c1b4a6" />
            <stop offset=".8" stopColor="#88786c" />
            <stop offset="1" stopColor="#f5e9d9" />
          </linearGradient>
          <radialGradient id={id + "key"} cx=".35" cy=".22" r=".85">
            <stop stopColor="#fffdfa" />
            <stop offset=".72" stopColor="#e0d4c5" />
            <stop offset="1" stopColor="#92816e" />
          </radialGradient>
        </defs>
        <g textAnchor="middle" fill="#705547" fontSize="17" fontWeight="600">
          <text x="192" y="24">
            Mano izquierda
          </text>
          <text x="426" y="24">
            Mano derecha
          </text>
        </g>
        <path
          d="M86 47v-9h206v9M350 47v-9h154v9"
          stroke="#c5a998"
          fill="none"
          strokeWidth="1.5"
        />
        <rect
          x="9"
          y="72"
          width="602"
          height="58"
          rx="8"
          fill={fl ? metal : "#352722"}
          stroke="#766354"
        />
        {fl ? (
          <ellipse
            cx="37"
            cy="101"
            rx="18"
            ry="10"
            fill="#44372d"
            stroke="#feecda"
            strokeWidth="3"
          />
        ) : (
          <path d="M7 110L12 89L51 72V130Z" fill="#221b18" />
        )}
        {[55, 310, 526, 597].map((x) => (
          <rect
            key={x}
            x={x}
            y="69"
            width="8"
            height="64"
            rx="3"
            fill={metal}
            stroke="#8a7e71"
          />
        ))}
        <rect
          x="114"
          y="57"
          width="435"
          height="8"
          rx="4"
          fill={metal}
          stroke="#8c7b68"
        />
        {positions.map((x, i) => {
          const down = keys?.includes("T123456"[i]) ?? false;
          return (
            <g key={i} transform={"translate(" + x + " 100)"}>
              <rect x="-4" y="-39" width="8" height="40" rx="4" fill={metal} />
              <circle cy="4" r="24" fill="#4b3927" />
              <circle r="24" fill={metal} stroke="#857466" />
              <g className={styles.pad} data-lit={down}>
                <circle
                  r="19"
                  fill={down ? "#a3411f" : "url(#" + id + "key)"}
                  stroke={down ? "#ffe2b0" : "#aa9887"}
                  strokeWidth="2"
                />
                {down && <circle r="6" fill="#fff7ea" />}
              </g>
              <text
                textAnchor="middle"
                fontWeight="600"
                fontSize="17"
                y="58"
                fill={down ? "#9f401f" : "#5c493b"}
              >
                {i === 0 ? "Pulgar" : ((i - 1) % 3) + 1}
              </text>
            </g>
          );
        })}
        <g transform="translate(563 100)">
          <rect
            x="-22"
            y="-14"
            width="44"
            height="30"
            rx="14"
            stroke="#866b59"
            fill={extra ? "#a3411f" : metal}
          />
          {extra && <circle r="5" fill="#fff" />}
          <text textAnchor="middle" y="58" fontSize="16" fill="#5c493b">
            Aux.
          </text>
        </g>
      </svg>
      <div className={styles.caption}>
        {!notes.length
          ? "Sigue las llaves iluminadas"
          : keys === undefined
            ? "Sin digitación disponible"
            : !keys
              ? "Todas las llaves abiertas"
              : (keys.includes("T") ? "Pulgar · " : "") +
                ["123", "456"]
                  .map(
                    (group, i) =>
                      (i ? "Der. " : "Izq. ") +
                      ([...group]
                        .flatMap((k, j) => (keys.includes(k) ? [j + 1] : []))
                        .join(" ") || "libre"),
                  )
                  .join(" · ") +
                (extra
                  ? " · " + [...extra].map((k) => aux[k]).join(" + ")
                  : "")}
      </div>
      <small>
        {fl ? "Flauta travesera" : "Clarinete"} · Sistema Boehm · 1 índice, 2
        medio, 3 anular
      </small>
    </>
  );
}

const Card = memo(function Card({
  track,
  name,
  notes,
  shift,
  playing,
}: {
  track: Track;
  name: string;
  notes: Note[];
  shift: number;
  playing: boolean;
}) {
  const [view, setView] = useState<Kind | "auto">("auto");
  const kind = view === "auto" ? family(track) : view;
  const wind = kind === "flute" || kind === "clarinet";
  const labels = Array.from(
    new Set(notes.map((n) => pitch(wind ? n.writtenMidi : n.midi))),
  );
  const active = notes.length > 0;
  return (
    <article
      className={styles.card}
      data-track={track.index}
      data-active={active}
      data-playing={playing}
      aria-label={name}
    >
      <div className={styles.top}>
        <h3>{name}</h3>
        <select
          aria-label={"Guía de " + name}
          value={view}
          onChange={(e) => setView(e.target.value as Kind | "auto")}
        >
          <option value="auto">{captions[family(track)]} · Auto</option>
          {(["piano", "guitar", "notes"] as const)
            .filter((v) => v !== family(track))
            .map((v) => (
              <option value={v} key={v}>
                {captions[v]}
              </option>
            ))}
        </select>
      </div>
      <div className={styles.readout}>
        <span className={styles.pip} />
        <span>{active ? (playing ? "Ahora" : "Posición") : "Silencio"}</span>
        <b key={notes.map((n) => n.attack).join("-")}>
          {labels.join(" · ") || "—"}
        </b>
        {wind && notes.some((n) => n.writtenMidi !== n.midi) && (
          <span>Suena {notes.map((n) => pitch(n.midi)).join(" ")}</span>
        )}
      </div>
      <div className={styles.visual}>
        {kind === "piano" ? (
          <>
            <Keyboard track={track} notes={notes} shift={shift} />
            <div className={styles.caption}>
              {notes.some((n) => n.midi < 21 || n.midi > 108)
                ? "Hay notas fuera del piano de 88 teclas"
                : active
                  ? "Pulsa " + labels.join(" + ")
                  : "Sigue las teclas iluminadas"}
            </div>
            <small>Los números indican la octava · Do4 es el do central</small>
          </>
        ) : kind === "notes" ? (
          <div className={styles.pitch}>{labels.join(" · ") || "—"}</div>
        ) : kind === "flute" || kind === "clarinet" ? (
          <Winds notes={notes} fl={kind === "flute"} />
        ) : (
          <Strings track={track} notes={notes} kind={kind} />
        )}
      </div>
    </article>
  );
});

export default function BeginnerVisualGuide({
  snapshot,
  onMix,
  onToggleMetronome,
  youtubeUrl,
  children,
  loading,
}: {
  snapshot: PlayerSnapshot;
  onMix: (selected: number[] | null) => void;
  onToggleMetronome: () => void;
  youtubeUrl?: string | null;
  children: ReactNode;
  loading: boolean;
}) {
  const {
    tracks,
    activeNotes,
    currentMeasure,
    beat,
    beatsPerBar,
    isPlaying,
    isPlayerReady,
    metronomeEnabled,
    transposeSemitones,
  } = snapshot;
  const [selection, setSelection] = useState<number[] | null>(null);
  const [isolate, setIsolate] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [video, setVideo] = useState(false);
  const selected = useMemo(() => {
    if (selection) return selection;
    const fl = tracks.find((t) => family(t) === "flute");
    const vn = tracks.find((t) => family(t) === "violin");
    return fl && vn
      ? [fl.index, vn.index]
      : tracks.slice(0, 2).map((t) => t.index);
  }, [tracks, selection]);
  const grouped = useMemo(
    () =>
      tracks.map((t) => activeNotes.filter((n) => n.trackIndex === t.index)),
    [tracks, activeNotes],
  );
  const displayNames = useMemo(
    () =>
      tracks.map((t, i) => {
        const name = t.name
          .replace(/^Violin\b/, "Violín")
          .replace("Guitarra clasica", "Guitarra clásica")
          .replace("Clarinete en Si bemol", "Clarinete en Si♭");
        const matches = tracks.filter((a) => clean(a.name) === clean(t.name));
        return matches.length > 1
          ? name + " " + (matches.findIndex((a) => a.index === i) + 1)
          : name;
      }),
    [tracks],
  );
  useEffect(() => {
    if (!isPlayerReady) return;
    onMix(isolate ? selected : []);
    return () => onMix(null);
  }, [isPlayerReady, isolate, onMix, selected]);
  function toggle(i: number) {
    if (selected.includes(i)) {
      if (selected.length > 1) setSelection(selected.filter((k) => k !== i));
    } else setSelection([...selected, i]);
  }
  return (
    <section className={styles.guide} aria-label="Guía de instrumentos">
      <div
        className={styles.inner}
        data-expanded={expanded}
        data-multi={selected.length > 2}
        data-ensemble={selected.length > 1}
      >
        <div className={styles.row}>
          <h2>
            Pistas{" "}
            <small>
              {selected.length} de {tracks.length}
            </small>
          </h2>
          <button
            type="button"
            className={styles.expand}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Listo" : "Elegir instrumentos"}
          </button>
          <div className={styles.controls}>
            {children}
            {tracks.length > 1 && (
              <select
                aria-label="Qué escuchar"
                value={isolate ? "selected" : "all"}
                onChange={(e) => setIsolate(e.target.value === "selected")}
              >
                <option value="all">Escuchar todo</option>
                <option value="selected">Solo los visibles</option>
              </select>
            )}
            <button onClick={onToggleMetronome} aria-pressed={metronomeEnabled}>
              <GraphicEqRoundedIcon fontSize="small" />
              Metrónomo
            </button>
            {youtubeUrl && (
              <button aria-pressed={video} onClick={() => setVideo(!video)}>
                Video guía
              </button>
            )}
          </div>
        </div>
        {tracks.length > 1 && (
          <div
            className={styles.picker}
            role="group"
            aria-label="Instrumentos visibles"
          >
            {tracks.map((t) => (
              <button
                key={t.index}
                aria-pressed={selected.includes(t.index)}
                disabled={selected.length === 1 && selected[0] === t.index}
                onClick={() => toggle(t.index)}
              >
                {selected.includes(t.index) ? (
                  <CheckRoundedIcon fontSize="small" />
                ) : (
                  <AddRoundedIcon fontSize="small" />
                )}
                {displayNames[t.index]}
              </button>
            ))}
            {tracks.length > 2 && (
              <button
                className={styles.all}
                onClick={() =>
                  setSelection(
                    selected.length === tracks.length
                      ? null
                      : tracks.map((t) => t.index),
                  )
                }
              >
                {selected.length === tracks.length
                  ? "Vista inicial"
                  : "Ver todos"}
              </button>
            )}
          </div>
        )}
        <div className={styles.tempo}>
          <strong>Compás {currentMeasure}</strong>
          <b className={styles.chord} aria-label={"Acorde actual · "+(snapshot.detectedChord||"sin identificar")}>{snapshot.detectedChord||"Acorde —"}</b>
          <div
            className={styles.beats}
            aria-label={"Pulso " + beat + " de " + beatsPerBar}
          >
            {Array.from({ length: Math.min(beatsPerBar, 16) }, (_, i) => (
              <i key={i} data-on={beat === i + 1} />
            ))}
          </div>
          <span>
            {snapshot.phase === "error"
              ? "Error de reproducción"
              : loading || !isPlayerReady
                ? "Preparando audio…"
                : isPlaying
                  ? isolate
                    ? "Suenan los instrumentos visibles"
                    : tracks.length === 1
                      ? "Reproduciendo"
                      : "Suena todo el conjunto"
                  : snapshot.positionMs > 0
                    ? "En pausa · Revisa la posición"
                    : "Pulsa reproducir para seguir las notas"}
          </span>
        </div>
        {snapshot.error && <p role="alert">{snapshot.error}</p>}
        {video && youtubeUrl && (
          <iframe
            className="mx-auto mb-4 aspect-video w-full max-w-md rounded-xl"
            src={youtubeUrl}
            title="Video guía"
            allowFullScreen
          />
        )}
        <div className={styles.cards} data-count={selected.length}>
          {tracks
            .filter((t) => selected.includes(t.index))
            .map((track) => (
              <Card
                key={track.index}
                track={track}
                name={displayNames[track.index]}
                notes={grouped[track.index]}
                shift={transposeSemitones}
                playing={isPlaying}
              />
            ))}
        </div>
      </div>
    </section>
  );
}
