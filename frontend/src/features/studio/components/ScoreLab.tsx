"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { useAlphaTabPlayer } from "@/features/workspace/player/useAlphaTabPlayer";
import { midiToMusicXml } from "@/features/workspace/player/midiToMusicXml";
import BeginnerVisualGuide from "@/features/workspace/components/BeginnerVisualGuide";
import InteractiveStage, { useStageView } from "@/features/workspace/stage/InteractiveStage";
import MasterVolume from "@/features/workspace/components/MasterVolume";

import FileUploadOutlinedIcon from "@mui/icons-material/FileUploadOutlined";
import MusicNoteOutlinedIcon from "@mui/icons-material/MusicNoteOutlined";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import type { StudioVersion, StudioWork, StudioQualityReport } from "../types";
import reports from "../../../../public/qa-scores/reports.json";

const examples = [
  {
    id: "moonlight",
    title: "Sonata Claro de luna",
    composer: "Ludwig van Beethoven",
    description: "I. Adagio sostenuto · Op. 27 n.º 2",
    level: "intermediate",
  },
  {
    id: "minuet",
    title: "Minueto en sol mayor",
    composer: "Christian Petzold",
    description: "Atribuido a Christian Petzold",
    level: "beginner",
  },
  {
    id: "gymnopedie",
    title: "Gymnopédie n.º 1",
    composer: "Erik Satie",
    description: "Erik Satie",
    level: "intermediate",
  },
  {
    id: "clair-de-lune",
    title: "Clair de lune",
    composer: "Claude Debussy",
    description: "Claude Debussy",
    level: "advanced",
  },
  {
    id: "symphony-5",
    title: "Sinfonía n.º 5",
    composer: "Ludwig van Beethoven",
    description: "Beethoven · Arreglo para piano",
    level: "advanced",
  },
] as const;

type Example = (typeof examples)[number];
type Score = {
  name: string;
  blob: Blob;
  example?: Example["id"];
  parts: number;
  measures: number;
  localOnly?: boolean;
  convertedFromMidi?: boolean;
};
type Details = {
  title: string;
  credit: string;
  level: string;
  instrument: string;
  summary: string;
  arranger: string;
};
type Draft = Details & { score: Score };
type Remote = { workId: string; editionId: string; version?: StudioVersion };
type Session = { permissions: string[]; displayName: string };
type Quality = Pick<
  StudioQualityReport,
  "status" | "summary" | "metrics" | "issues"
>;
const empty = {
  title: "",
  credit: "",
  level: "beginner",
  instrument: "",
  summary: "",
  arranger: "",
};
const levels: Record<string, string> = {
  beginner: "Inicial",
  intermediate: "Intermedio",
  advanced: "Avanzado",
  virtuoso: "Virtuoso",
};
const steps = ["Archivo", "Escuchar", "Detalles", "Revisar", "Compartir"];

async function post<T>(path: string, body?: FormData | string): Promise<T> {
  const response = await fetch("/api/studio/" + path, {
    method: "POST",
    body,
    headers:
      typeof body === "string"
        ? { "Content-Type": "application/json" }
        : body instanceof FormData && body.has("compressedScore")
          ? { "X-Score-Compression": "gzip" }
          : undefined,
  });
  if (response.status === 413)
    throw new Error(
      "El servidor rechazó el tamaño del archivo. Prueba una exportación más ligera.",
    );
  const result = await response.json();
  if (!response.ok)
    throw new Error(
      [result.message || result.error || "No se pudo completar el envío."]
        .flat()
        .join(" "),
    );
  return result as T;
}

const LOCAL_PRACTICE_EXT = /\.(mxl|gp|gp3|gp4|gp5|gpx|gp7)$/i;
const MIDI_EXT = /\.(mid|midi)$/i;

async function readFile(file: File, example?: Example) {
  if (!file.size || file.size > 20 * 1024 * 1024) {
    throw new Error("Elige un archivo musical de hasta 20 MB.");
  }
  if (MIDI_EXT.test(file.name)) {
    const cleanName = file.name.replace(MIDI_EXT, "");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const converted = midiToMusicXml(bytes, cleanName);
    const score: Score = {
      name: cleanName + ".musicxml",
      blob: new Blob([converted.xml], { type: "application/xml" }),
      parts: converted.parts,
      measures: converted.measures,
      convertedFromMidi: true,
    };
    const details = {
      ...empty,
      title: cleanName.slice(0, 140),
      credit: "Importado desde MIDI",
      instrument: converted.parts > 1 ? "Ensamble" : "Instrumento",
      summary: "Convertido automáticamente desde MIDI en tu navegador.",
    };
    return { score, details };
  }
  if (LOCAL_PRACTICE_EXT.test(file.name)) {
    const cleanName = file.name.replace(LOCAL_PRACTICE_EXT, "");
    const score: Score = {
      name: file.name,
      blob: file,
      parts: 0,
      measures: 0,
      localOnly: true,
    };
    const details = {
      ...empty,
      title: cleanName.slice(0, 140),
      credit: "Práctica local",
      instrument: "Ensamble",
      summary: "Archivo abierto solo en tu navegador (Guitar Pro / MXL).",
    };
    return { score, details };
  }
  if (!/\.(musicxml|xml)$/i.test(file.name))
    throw new Error(
      "Elige un archivo .musicxml, .xml, .mxl, Guitar Pro (.gp, .gp5, .gpx) o MIDI (.mid) de hasta 20 MB.",
    );
  const xml = (await file.text()).replace(
    /<!DOCTYPE\s+score-(?:partwise|timewise)\s+(?:PUBLIC|SYSTEM)\s+[^<>\[\]]*>/i,
    "",
  );
  if (/<!DOCTYPE|<!ENTITY/i.test(xml))
    throw new Error(
      "Exporta el MusicXML sin entidades ni definiciones externas.",
    );
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (
    doc.querySelector("parsererror") ||
    !["score-partwise", "score-timewise"].includes(
      doc.documentElement.localName,
    ) ||
    !doc.querySelector("note")
  )
    throw new Error(
      "No encontramos una partitura con notas. Vuelve a exportarla como MusicXML sin comprimir.",
    );
  const text = (query: string) =>
    doc.querySelector(query)?.textContent?.trim() || "";
  const parts = doc.querySelectorAll("score-part").length;
  const measures =
    doc.documentElement.localName === "score-timewise"
      ? doc.querySelectorAll("score-timewise > measure").length
      : doc.querySelectorAll("score-partwise > part:first-of-type > measure")
          .length;
  const score: Score = {
    name: file.name,
    blob: new Blob([xml], { type: "application/xml" }),
    example: example?.id,
    parts,
    measures,
  };
  const details = {
    ...empty,
    title: (
      example?.title ||
      text("work-title") ||
      text("movement-title") ||
      file.name.replace(/\.(musicxml|xml)$/i, "")
    ).slice(0, 140),
    credit: (example?.composer || text('creator[type="composer"]')).slice(
      0,
      120,
    ),
    instrument: example
      ? "Piano"
      : parts > 1
        ? "Ensamble"
        : text("score-part part-name").slice(0, 80),
    level: example?.level || "beginner",
    summary: example ? "Versión para piano · " + example.description : "",
  };
  return { score, details };
}

function Report({ quality }: { quality: Quality }) {
  const { metrics, summary } = quality;
  return (
    <div
      className={
        "my-5 rounded-xl border p-4 text-sm " +
        (quality.status === "blocked"
          ? "border-[#e4b99b] bg-[#fff4eb]"
          : "border-[#c5dacb] bg-[#f3f8f3]")
      }
    >
      <strong>
        {quality.status === "blocked"
          ? "Hay aspectos que corregir antes de enviar"
          : quality.status === "warning"
            ? "Puedes continuar con advertencias"
            : "Partitura lista para revisión"}
      </strong>
      <p className="mt-1">
        {metrics.measures} compases · {metrics.notes} notas · {summary.errors}{" "}
        errores · {summary.warnings} advertencias
      </p>
      {quality.issues
        .filter((i) => i.severity !== "info")
        .slice(0, 5)
        .map((issue, i) => (
          <p className="mt-2" key={i}>
            {issue.measure ? "Compás " + issue.measure + " · " : ""}
            {issue.message}
          </p>
        ))}
    </div>
  );
}
const box = "rounded-2xl border border-[#e5d5c9] bg-white p-5 shadow-sm";
const input =
  "mt-2 block w-full rounded-lg border border-[#d8c8bc] bg-white px-3 py-3 text-sm";
const primary =
  "rounded-xl bg-[#8d3f21] px-5 py-3 text-sm font-bold text-white hover:bg-[#733217] disabled:opacity-50";
const secondary =
  "rounded-xl border border-[#d8c8bc] bg-[#fff9f4] px-4 py-3 text-sm font-semibold text-[#713b25] hover:bg-[#f7ece4]";

function draftStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("contemporaneo-score-lab", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("drafts");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function draftOperation(
  action: "read" | "write" | "delete",
  draft?: Draft,
): Promise<Draft | undefined> {
  const db = await draftStore();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(
      "drafts",
      action === "read" ? "readonly" : "readwrite",
    );
    const store = transaction.objectStore("drafts");
    const request =
      action === "read"
        ? store.get("current")
        : action === "write"
          ? store.put(draft, "current")
          : store.delete("current");
    let result: Draft | undefined;
    request.onsuccess = () => {
      result = request.result as Draft | undefined;
    };
    transaction.oncomplete = () => {
      db.close();
      resolve(result);
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
    transaction.onabort = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

function Preview({
  url,
  scoreName,
  title,
  credit,
  localOnly,
  convertedFromMidi,
  onNext,
  onBack,
  replacing,
}: {
  url: string;
  scoreName: string;
  title: string;
  credit: string;
  localOnly?: boolean;
  convertedFromMidi?: boolean;
  onNext: () => void;
  onBack: () => void;
  replacing: boolean;
}) {
  const { containerRef, scrollRef, snapshot, getPreciseClock, actions } = useAlphaTabPlayer(
    url,
    title,
    credit,
  );
  const stageView = useStageView();
  const [viewMode, setViewMode] = useState<"instruments" | "score">("instruments");
  const [localAudio, setLocalAudio] = useState<{
    url: string;
    name: string;
    volume: number;
    synthBackup: number | null;
  } | null>(null);
  const localAudioRef = useRef<HTMLAudioElement>(null);
  const lastSyncRef = useRef(0);

  useEffect(() => {
    const audioUrl = localAudio?.url;
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [localAudio?.url]);

  useEffect(() => {
    const el = localAudioRef.current;
    if (!el || !localAudio) return;
    el.volume = Math.max(0, Math.min(1, localAudio.volume));
    el.playbackRate = snapshot.playbackSpeed;
    const targetSec = Math.max(0, snapshot.positionMs / 1000);
    const now = performance.now();
    if (Math.abs(el.currentTime - targetSec) > 0.25 && now - lastSyncRef.current > 180) {
      lastSyncRef.current = now;
      try {
        el.currentTime = targetSec;
      } catch {}
    }
    if (snapshot.isPlaying && !snapshot.countInBeat) {
      if (el.paused) void el.play().catch(() => {});
    } else if (!el.paused) {
      el.pause();
    }
  }, [localAudio, snapshot.isPlaying, snapshot.countInBeat, snapshot.positionMs, snapshot.playbackSpeed]);

  return (
    <section className={box}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold">
            {title || "Escucha y revisa"}
          </h2>
          <p className="mt-1 text-sm text-[#68574f]">
            {credit} · {convertedFromMidi ? "Convertido desde MIDI · " : ""}Vista previa con sonido sintetizado
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Modo de vista previa" className="inline-flex rounded-full border border-[#e4cbb9] bg-[#fff6ec] p-0.5 text-xs font-semibold">
            <button
              type="button"
              aria-pressed={viewMode === "instruments"}
              onClick={() => setViewMode("instruments")}
              className={"rounded-full px-3 py-1.5 " + (viewMode === "instruments" ? "bg-[#8d3f21] text-white" : "text-[#7d371c]")}
            >
              Instrumentos
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "score"}
              onClick={() => setViewMode("score")}
              className={"rounded-full px-3 py-1.5 " + (viewMode === "score" ? "bg-[#8d3f21] text-white" : "text-[#7d371c]")}
            >
              Partitura
            </button>
          </div>
          <span className="rounded-full bg-[#f7ece4] px-3 py-1 text-xs font-bold text-[#8d3f21]">
            Compás {snapshot.currentMeasure}
          </span>
        </div>
      </div>
      <div className="my-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={primary}
          disabled={!snapshot.isPlayerReady}
          onClick={actions.playPause}
        >
          {snapshot.isPlaying ? "Pausar" : "Reproducir"}
        </button>
        <button
          type="button"
          className={secondary}
          disabled={!snapshot.isPlayerReady}
          onClick={actions.stop}
        >
          Detener
        </button>
        <label className="text-sm">
          Velocidad{" "}
          <select
            className="rounded border border-[#d8c8bc] p-2"
            value={snapshot.playbackSpeed}
            onChange={(e) => actions.setPlaybackSpeed(Number(e.target.value))}
          >
            {[0.5, 0.75, 1, 1.25, 1.5].map((speed) => (
              <option key={speed} value={speed}>
                {speed}×
              </option>
            ))}
          </select>
        </label>
        <select
          aria-label="Calidad de sonido"
          className="rounded border border-[#d8c8bc] bg-white p-2 text-sm"
          value={snapshot.soundFontProfile}
          onChange={(e) => actions.setSoundFontProfile(e.target.value as "studio" | "light")}
        >
          <option value="studio">Estudio · FluidR3Mono GM</option>
          <option value="light">Ligero · Sonivox GM</option>
        </select>
        <MasterVolume value={snapshot.masterVolume} onChange={actions.setMasterVolume} />
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#ead8ca] bg-[#fffaf5] px-3 py-2 text-xs">
        <label className="cursor-pointer rounded-lg border border-[#d8c8bc] bg-white px-3 py-1.5 font-semibold text-[#7d371c] hover:border-[#8d3f21]">
          <span>{localAudio ? "Cambiar .wav / .mp3" : "Audio local (.wav / .mp3)"}</span>
          <input
            type="file"
            accept="audio/*,.wav,.mp3,.ogg,.m4a"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              setLocalAudio((prev) => ({
                url: URL.createObjectURL(file),
                name: file.name,
                volume: prev?.volume ?? 0.9,
                synthBackup: prev?.synthBackup ?? null,
              }));
            }}
          />
        </label>
        {localAudio ? (
          <>
            <audio ref={localAudioRef} src={localAudio.url} preload="auto" className="hidden" />
            <span className="max-w-44 truncate font-semibold text-[#3d2d27]" title={localAudio.name}>
              {localAudio.name}
            </span>
            <input
              type="range"
              aria-label="Volumen audio local"
              min="0"
              max="1"
              step="0.05"
              value={localAudio.volume}
              onChange={(e) => setLocalAudio({ ...localAudio, volume: Number(e.target.value) })}
              className="w-24 accent-[#8d3f21]"
            />
            <button
              type="button"
              onClick={() => {
                if (localAudio.synthBackup === null) {
                  const prevMaster = snapshot.masterVolume;
                  actions.setMasterVolume(0);
                  setLocalAudio({ ...localAudio, synthBackup: prevMaster });
                } else {
                  actions.setMasterVolume(localAudio.synthBackup);
                  setLocalAudio({ ...localAudio, synthBackup: null });
                }
              }}
              className="rounded-lg border border-[#d8c8bc] bg-white px-2.5 py-1.5 font-semibold text-[#7d371c]"
            >
              {localAudio.synthBackup === null ? "Solo audio local" : "Restaurar MIDI"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (localAudio.synthBackup !== null) actions.setMasterVolume(localAudio.synthBackup);
                setLocalAudio(null);
              }}
              className="font-semibold text-[#8d3f21] hover:underline"
            >
              Quitar
            </button>
          </>
        ) : (
          <span className="text-[#725f57]">
            Opcional: escucha tu grabación real en paralelo (solo en tu navegador).
          </span>
        )}
      </div>
      <input
        className="mb-3 w-full accent-[#8d3f21]"
        aria-label="Posición de reproducción"
        type="range"
        min={0}
        max={snapshot.durationMs || 1}
        disabled={!snapshot.isPlayerReady}
        value={snapshot.positionMs}
        onChange={(e) => actions.seek(Number(e.target.value))}
      />
      {snapshot.phase === "loading" ? (
        <p role="status" className="text-sm">
          Cargando partitura y sonido…
        </p>
      ) : null}
      {snapshot.error ? (
        <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">
          {snapshot.error}
        </p>
      ) : null}
      {viewMode === "instruments" && (
        <div
          className="relative flex h-[62vh] min-h-[480px] flex-col overflow-hidden rounded-xl border border-[#ead8ca] bg-cover bg-center"
          style={
            {
              backgroundImage: "url('/workspace/estudio.webp')",
              "--bg-panel": "#fffaf4",
              "--bg-score": "#f6efe6",
              "--ink-espresso": "#2f1b13",
              "--ink-muted": "#725f57",
              "--border-warm": "#e4cbb9",
              "--accent-copper": "#9b4322",
              "--accent-champagne": "#d8a66a",
              "--player-space": "0px",
            } as React.CSSProperties
          }
        >
          <InteractiveStage
            view={stageView}
            snapshot={snapshot}
            getPreciseClock={getPreciseClock}
            onSeekTick={actions.seekToTick}
            onInstrument={actions.setInstrument}
            onCapo={actions.setTrackCapo}
            onToggleMute={actions.toggleTrackMute}
            onPlayIfPaused={() => {
              if (!snapshot.isPlaying) actions.playPause();
            }}
            ensembleFallback={
              <BeginnerVisualGuide
                snapshot={snapshot}
                onInstrument={actions.setInstrument}
                loading={snapshot.phase === "loading"}
                onSelect={actions.showTracks}
              />
            }
          />
        </div>
      )}
      <div
        ref={scrollRef}
        aria-hidden={viewMode === "instruments"}
        className={
          viewMode === "instruments"
            ? "pointer-events-none fixed left-0 top-0 -z-10 h-[720px] w-[1000px] opacity-0"
            : "max-h-[55vh] min-h-48 overflow-auto rounded-lg border border-[#ead8ca] bg-white"
        }
      >
        <div ref={containerRef} className="alphatab-score" />
        {snapshot.credits.length > 0 && <footer className="space-y-1 px-5 pb-6 pt-4 text-center text-xs leading-5 text-[#725f57]">{snapshot.credits.map((credit,i)=><p key={i}>{credit}</p>)}</footer>}
      </div>
      {snapshot.tracks.length ? (
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-[#68574f]">
          {snapshot.tracks.map((track) => (
            <span
              key={track.index}
              className="rounded-full bg-[#f7ece4] px-3 py-1"
            >
              {track.name}
            </span>
          ))}
        </div>
      ) : null}
      <div className="mt-5 flex flex-wrap justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button className={secondary} onClick={onBack}>
            {replacing ? "Volver a revisión" : "Cambiar archivo"}
          </button>
          {convertedFromMidi && (
            <a href={url} download={scoreName} className={secondary}>
              Descargar .musicxml
            </a>
          )}
        </div>
        {localOnly ? (
          <span className="rounded-xl border border-[#e4cbb9] bg-[#fff6ec] px-4 py-3 text-xs font-semibold text-[#7d371c]">
            Modo práctica local (para publicar en Studio exporta a .musicxml)
          </span>
        ) : (
          <button
            className={primary}
            disabled={snapshot.phase !== "ready"}
            onClick={onNext}
          >
            {replacing ? "Revisar corrección" : "Continuar a detalles"}
          </button>
        )}
      </div>
    </section>
  );
}

export default function ScoreLab() {
  const [step, setStep] = useState(1);
  const [score, setScore] = useState<Score | null>(null);
  const [url, setUrl] = useState("");
  const [details, setDetails] = useState<Details>(empty);
  const [rights, setRights] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [session, setSession] = useState<Session | null | undefined>();
  const [remote, setRemote] = useState<Remote | null>(null);
  const [sent, setSent] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const { title, credit, level, instrument, summary, arranger } = details;
  const canUpload = session?.permissions?.includes("creator:upload");
  const example = score?.example;
  const quality = example
    ? (reports[example] as Quality)
    : remote?.version?.validationReport.quality;
  const blocked =
    quality?.status === "blocked" ||
    remote?.version?.validationStatus === "blocked";
  const demo = !!example || !canUpload;
  const change = (key: keyof Details, value: string) =>
    setDetails((old) => ({ ...old, [key]: value }));
  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => setSession(data.user ?? null))
      .catch(() => setSession(null));
  }, []);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  function go(next: number) {
    setMessage("");
    setStep(next);
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "No se pudo completar la operación.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function load(file: File, sample?: Example, replacing = false) {
    const parsed = await readFile(file, sample);
    setScore(parsed.score);
    setUrl(URL.createObjectURL(parsed.score.blob));
    setSent(false);
    setRights(false);
    if (replacing && remote) setRemote({ ...remote, version: undefined });
    else {
      setRemote(null);
      setDetails(parsed.details);
    }
    go(2);
  }
  async function tryExample(item: Example) {
    const r = await fetch("/qa-scores/" + item.id + ".musicxml");
    if (!r.ok) throw new Error("No se pudo abrir el ejemplo.");
    await load(new File([await r.blob()], item.id + ".musicxml"), item);
  }
  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void run(() => load(file));
  }
  async function save() {
    if (!score) return;
    await draftOperation("write", { score, ...details });
    setMessage(
      "Borrador guardado en este navegador. Puedes abrirlo desde el primer paso.",
    );
  }
  async function restore() {
    const draft = await draftOperation("read");
    if (!draft)
      throw new Error("Todavía no hay un borrador en este navegador.");
    const sample = examples.find(
      (item) =>
        item.id === draft.score.example ||
        (!draft.score.parts && draft.score.name === item.id + ".musicxml"),
    );
    await load(new File([draft.score.blob], draft.score.name), sample);
    setDetails((old) => ({
      ...old,
      title: draft.title,
      credit: draft.credit,
      level: draft.level,
      instrument: draft.instrument || old.instrument,
      summary: draft.summary || "",
      arranger: draft.arranger || "",
    }));
  }
  async function validate() {
    if (!score || demo || !rights) return;
    const data = new FormData();
    const threshold = 1024 * 1024 - 4096;
    if (score.blob.size > threshold) {
      if (typeof CompressionStream === "undefined")
        throw new Error(
          "Este navegador no puede comprimir la partitura. Prueba otro navegador o una exportación de menos de 1 MB.",
        );
      const stream = score.blob
        .stream()
        .pipeThrough(new CompressionStream("gzip"));
      const compressed = await new Response(stream).blob();
      if (compressed.size > threshold)
        throw new Error(
          "Incluso comprimida, la partitura supera el límite de envío de 1 MB. Exporta una sección más corta.",
        );
      data.append("compressedScore", compressed, score.name);
    } else {
      data.append("score", score.blob, score.name);
    }
    let draft = remote;
    if (!draft) {
      const work = await post<StudioWork>(
        "works",
        JSON.stringify({
          title,
          composer: credit,
          level,
          instrument,
          summary,
          arranger: arranger || undefined,
          accessTier: "free",
        }),
      );
      const edition = work.editions.find((e) => e.isDefault);
      if (!edition)
        throw new Error(
          "Se guardó la obra sin edición principal. Revísala en Creator Studio.",
        );
      draft = { workId: work.id, editionId: edition.id };
      setRemote(draft);
    }
    const { version } = await post<{ version: StudioVersion }>(
      "editions/" + draft.editionId + "/versions",
      data,
    );
    setRemote({ ...draft, version });
    go(4);
  }
  async function submit() {
    if (!demo) {
      if (!remote?.version || !rights || blocked) return;
      const { work } = await post<{ work: StudioWork }>(
        "works/" + remote.workId + "/submit",
      );
      if (work.status !== "review")
        throw new Error("Comprueba el estado de la obra en Creator Studio.");
    }
    setSent(true);
    go(5);
  }
  const chooser = (
    <input
      ref={fileRef}
      type="file"
      accept=".xml,.musicxml,.mxl,.gp,.gp3,.gp4,.gp5,.gpx,.gp7,.mid,.midi"
      hidden
      disabled={busy}
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) void run(() => load(file, undefined, !!remote));
      }}
    />
  );
  const back = (
    <button className={secondary} disabled={busy} onClick={() => go(step - 1)}>
      Atrás
    </button>
  );
  const start = (
    <button
      className={secondary}
      disabled={busy}
      onClick={() => {
        setRemote(null);
        setScore(null);
        setUrl("");
        setSent(false);
        go(1);
      }}
    >
      Elegir otra partitura
    </button>
  );
  return (
    <div className="mx-auto max-w-5xl">
      {chooser}
      <p className="text-xs font-bold uppercase tracking-[.18em] text-[#8d3f21]">
        Tu espacio musical
      </p>
      <h1
        tabIndex={-1}
        ref={heading}
        className="mt-2 font-serif text-4xl font-bold outline-none sm:text-5xl"
      >
        Compartir creación
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#68574f] sm:text-base">
        Escucha tu partitura y prepara su ficha. Puedes practicar todo el
        recorrido sin tener una cuenta.
      </p>
      <ol className="my-6 flex justify-between gap-1" aria-label="Progreso">
        {steps.map((label, i) => (
          <li
            key={label}
            aria-current={step === i + 1 ? "step" : undefined}
            className={
              "relative flex flex-1 flex-col items-center gap-2 text-[10px] font-semibold sm:text-sm " +
              (step >= i + 1 ? "text-[#8d3f21]" : "text-[#79665a]")
            }
          >
            {i > 0 && (
              <span
                className={
                  "absolute right-1/2 top-4 h-px w-full " +
                  (step > i ? "bg-[#a86342]" : "bg-[#e3cdbf]")
                }
              />
            )}
            <span
              className={
                "relative z-10 grid h-8 w-8 place-items-center rounded-full border text-sm " +
                (step >= i + 1
                  ? "border-[#8d3f21] bg-[#8d3f21] text-white"
                  : "border-[#dfcabb] bg-[#fff9f4]")
              }
            >
              {step > i + 1 || sent ? (
                <CheckRoundedIcon fontSize="small" />
              ) : (
                i + 1
              )}
            </span>
            {label}
          </li>
        ))}
      </ol>
      {message && (
        <p
          role="status"
          className="mb-4 rounded-xl border border-[#d8b8a5] bg-[#f7ece4] p-3 text-sm"
        >
          {message}
        </p>
      )}
      {busy && (
        <p role="status" className="mb-4 text-sm text-[#8d3f21]">
          Procesando…
        </p>
      )}
      {step === 1 && (
        <div className="grid gap-5 md:grid-cols-2">
          <section className={box + " flex flex-col"}>
            <h2 className="font-serif text-2xl font-bold">Sube tu partitura</h2>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={drop}
              className={
                "my-5 flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed px-3 py-8 text-center " +
                (dragging
                  ? "border-[#8d3f21] bg-[#f7ece4]"
                  : "border-[#d8c8bc] bg-[#fff9f4]")
              }
            >
              <span className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-[#f5e6da] text-[#8d3f21]">
                <FileUploadOutlinedIcon fontSize="large" />
              </span>
              <p className="mb-4 font-semibold">Arrastra tu archivo aquí</p>
              <button
                disabled={busy}
                className={primary}
                onClick={() => fileRef.current?.click()}
              >
                Elegir archivo
              </button>
              <p className="mt-4 text-xs text-[#68574f]">
                MusicXML (.musicxml, .xml, .mxl), Guitar Pro (.gp, .gp5, .gpx) o MIDI (.mid) · Hasta 20 MB
              </p>
            </div>
            <details className="text-sm leading-6 text-[#68574f]">
              <summary className="cursor-pointer font-semibold text-[#8d3f21]">
                ¿Cómo consigo un MusicXML?
              </summary>
              Abre tu obra en un editor como MuseScore. En Archivo, elige
              Exportar y selecciona MusicXML sin comprimir. Si solo tienes una
              foto, un PDF o una grabación, prueba primero un ejemplo.
            </details>
            <p className="my-3 text-xs leading-5 text-[#68574f]">
              La vista previa se abre en tu navegador. Tú decides cuándo subir
              tu obra a Studio.
            </p>
            <button
              disabled={busy}
              className={secondary}
              onClick={() => void run(restore)}
            >
              Recuperar borrador local
            </button>
          </section>
          <section className={box}>
            <h2 className="font-serif text-2xl font-bold">
              Prueba con un ejemplo
            </h2>
            <p className="my-2 text-sm text-[#68574f]">
              Explora los cinco pasos sin publicar nada.
            </p>
            {examples.map((item, i) => (
              <button
                key={item.id}
                disabled={busy}
                onClick={() => void run(() => tryExample(item))}
                style={
                  i === 0
                    ? {
                        backgroundImage:
                          "linear-gradient(90deg,rgba(36,15,6,.95),rgba(36,15,6,.38)),url('/tocando_piano.jpeg')",
                      }
                    : undefined
                }
                className={
                  "flex w-full items-center gap-3 text-left " +
                  (i === 0
                    ? "my-4 rounded-xl bg-[#442413] bg-cover bg-center p-5 text-white hover:brightness-110"
                    : "border-b border-[#efe3db] py-3 hover:bg-[#fff9f4]")
                }
              >
                {i > 0 && (
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f7ece4] text-[#8d3f21]">
                    <MusicNoteOutlinedIcon fontSize="small" />
                  </span>
                )}
                <span className="flex-1">
                  {i === 0 && (
                    <span className="text-[10px] font-bold uppercase tracking-[.16em]">
                      Ludwig van Beethoven
                    </span>
                  )}
                  <strong
                    className={
                      i === 0
                        ? "my-1 block font-serif text-2xl"
                        : "block text-sm"
                    }
                  >
                    {item.title}
                  </strong>
                  <span
                    className={
                      "block text-xs " +
                      (i === 0 ? "text-white" : "text-[#68574f]")
                    }
                  >
                    {item.description}
                  </span>
                </span>
                <ArrowForwardRoundedIcon fontSize="small" />
              </button>
            ))}
            <p className="mt-4 text-xs text-[#68574f]">
              Partituras de{" "}
              <a
                className="underline"
                href="https://github.com/musetrainer/library"
              >
                MuseTrainer
              </a>{" "}
              · Piano
            </p>
          </section>
        </div>
      )}
      {score && step > 1 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-[#68574f]">
          <span className="min-w-0 break-all">
            {score.name}
            {!score.localOnly && ` · ${score.measures} compases · ${score.parts} ${score.parts === 1 ? "parte" : "partes"}`}
          </span>
          {score.localOnly && (
            <span className="rounded-full bg-[#f5e6da] px-3 py-1 text-xs font-bold text-[#8d3f21]">
              Práctica local · Guitar Pro / MIDI / MXL
            </span>
          )}
          {example && (
            <span className="rounded-full bg-[#f5e6da] px-3 py-1 text-xs font-bold text-[#8d3f21]">
              Ejemplo · Solo práctica
            </span>
          )}
        </div>
      )}
      {step === 2 && score && url && (
        <Preview
          key={url}
          url={url}
          scoreName={score.name}
          title={title}
          credit={credit}
          localOnly={score.localOnly}
          convertedFromMidi={score.convertedFromMidi}
          onNext={() => go(remote ? 4 : 3)}
          onBack={() => {
            if (remote) go(4);
            else go(1);
          }}
          replacing={!!remote}
        />
      )}
      {step === 3 && (
        <form
          className={box}
          onSubmit={(e) => {
            e.preventDefault();
            if (
              [title, credit, instrument].some((s) => s.trim().length < 2) ||
              summary.trim().length < 10
            ) {
              setMessage(
                "Completa el título, autor e instrumento con al menos dos caracteres y la descripción con diez.",
              );
              return;
            }
            go(4);
          }}
        >
          <h2 className="font-serif text-2xl font-bold">
            Cuéntanos sobre la obra
          </h2>
          <p className="mt-2 text-sm text-[#68574f]">
            Revisa los datos que pudimos leer del archivo.
          </p>
          <div className="mt-5 grid gap-4 text-sm font-semibold sm:grid-cols-2">
            <label>
              Título
              <input
                required
                minLength={2}
                className={input}
                value={title}
                maxLength={140}
                onChange={(e) => change("title", e.target.value)}
              />
            </label>
            <label>
              Compositor o autor
              <input
                required
                minLength={2}
                className={input}
                value={credit}
                maxLength={120}
                onChange={(e) => change("credit", e.target.value)}
              />
            </label>
            <label>
              Instrumento o conjunto
              <input
                required
                minLength={2}
                className={input}
                placeholder="Por ejemplo, piano"
                value={instrument}
                maxLength={80}
                onChange={(e) => change("instrument", e.target.value)}
              />
            </label>
            <label>
              Nivel sugerido
              <select
                className={input}
                value={level}
                onChange={(e) => change("level", e.target.value)}
              >
                {Object.entries(levels).map(([v, name]) => (
                  <option key={v} value={v}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="sm:col-span-2">
              Descripción
              <textarea
                className={input}
                required
                minLength={10}
                maxLength={2000}
                rows={3}
                placeholder="Cuenta qué se puede practicar con esta pieza. Mínimo 10 caracteres."
                value={summary}
                onChange={(e) => change("summary", e.target.value)}
              />
            </label>
          </div>
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer font-semibold text-[#8d3f21]">
              Créditos adicionales
            </summary>
            <label>
              Arreglista (opcional)
              <input
                maxLength={120}
                className={input}
                value={arranger}
                onChange={(e) => change("arranger", e.target.value)}
              />
            </label>
          </details>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className={secondary} onClick={() => go(2)}>
              Volver a escuchar
            </button>
            <button className={primary}>Revisar ficha</button>
          </div>
        </form>
      )}
      {step >= 4 && score && (
        <section className={box}>
          <h2 className="break-words font-serif text-2xl font-bold">
            {sent
              ? demo
                ? "Práctica completada"
                : "Obra enviada a revisión"
              : step === 4
                ? "Revisa tu creación"
                : "Enviar a revisión editorial"}
          </h2>
          <div className="my-5 break-words rounded-xl border border-[#ead8ca] bg-[#fff9f4] p-4">
            <strong className="font-serif text-xl">{title}</strong>
            <p className="mt-1 text-sm">
              {credit}
              {arranger && " · Arreglo de " + arranger}
            </p>
            <p className="my-2 text-xs font-bold text-[#8d3f21]">
              {instrument} · {levels[level]} · Acceso gratuito
            </p>
            <p className="whitespace-pre-line text-sm">{summary}</p>
          </div>
          {sent ? (
            <div role="status" className="space-y-4 text-sm">
              <p>
                {demo
                  ? "La simulación terminó. Tu archivo se quedó en el navegador y no se creó ninguna obra en el catálogo."
                  : "Tu obra está en revisión. Sigue su estado en Creator Studio. Solo aparecerá en la biblioteca si se aprueba."}
              </p>
              {start}
            </div>
          ) : (
            <>
              {step === 4 && (
                <>
                  {quality && <Report quality={quality} />}
                  {example ? (
                    <p className="text-sm">
                      Este informe corresponde al ejemplo original.{" "}
                      {blocked
                        ? "Para practicar el envío completo, elige la sonata de Beethoven o el minueto."
                        : "Puedes simular el envío sin atribuirte los derechos de la obra."}
                    </p>
                  ) : !session ? (
                    <p className="text-sm">
                      Para enviar una obra real, guarda tu borrador e{" "}
                      <Link
                        className="font-bold text-[#8d3f21] underline"
                        href="/login?next=/laboratorio-partituras"
                      >
                        inicia sesión
                      </Link>
                      . Al volver, selecciona «Recuperar borrador local».
                    </p>
                  ) : !canUpload ? (
                    <p className="text-sm">
                      Puedes practicar el recorrido. Para enviar tu obra, guarda
                      el borrador y{" "}
                      <Link
                        className="font-bold text-[#8d3f21] underline"
                        href="/mi-cuenta#creadores"
                      >
                        solicita acceso de creador
                      </Link>
                      .
                    </p>
                  ) : (
                    <div className="space-y-3 text-sm">
                      <p>
                        {remote
                          ? "Tu borrador está en Creator Studio. Puedes sustituir la partitura antes de enviarla."
                          : "Al validar, se guardará un borrador privado en Creator Studio. La revisión editorial se solicita en el siguiente paso."}
                      </p>
                      <label className="flex items-start gap-3">
                        <input
                          className="mt-0.5 h-4 w-4 shrink-0 accent-[#8d3f21]"
                          type="checkbox"
                          checked={rights}
                          disabled={busy}
                          onChange={(e) => setRights(e.target.checked)}
                        />
                        Soy autor o tengo permiso para compartir esta partitura
                        y su arreglo de forma gratuita.
                      </label>
                    </div>
                  )}
                  <div className="mt-5 flex flex-wrap gap-3">
                    {remote ? (
                      <button
                        className={secondary}
                        disabled={busy}
                        onClick={() => fileRef.current?.click()}
                      >
                        Subir corrección
                      </button>
                    ) : (
                      back
                    )}
                    {blocked && example && start}
                    {!demo && !remote?.version ? (
                      <button
                        className={primary}
                        disabled={!rights || busy}
                        onClick={() => void run(validate)}
                      >
                        Guardar y validar en Studio
                      </button>
                    ) : (
                      <button
                        className={primary}
                        disabled={
                          blocked ||
                          busy ||
                          session === undefined ||
                          (!demo && !rights)
                        }
                        onClick={() => go(5)}
                      >
                        {demo ? "Practicar envío" : "Continuar a compartir"}
                      </button>
                    )}
                  </div>
                </>
              )}
              {step === 5 && (
                <>
                  <p className="text-sm leading-6">
                    {demo
                      ? "Simulación privada. En un envío real, el equipo editorial revisaría los créditos, los permisos y la partitura antes de publicarla."
                      : "Se enviará la versión validada al equipo editorial. La obra permanecerá privada hasta que se apruebe."}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    {back}
                    <button
                      className={primary}
                      disabled={busy}
                      onClick={() => void run(submit)}
                    >
                      {demo ? "Simular envío" : "Enviar a revisión"}
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </section>
      )}
      {step > 1 && !remote && !sent && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={busy}
            className={secondary}
            onClick={() => void run(save)}
          >
            Guardar borrador local
          </button>
          <p className="text-xs text-[#68574f]">
            Reemplaza el único borrador de este navegador.
          </p>
        </div>
      )}
      {remote && (
        <Link
          href="/studio"
          className="mt-5 inline-block text-sm font-bold text-[#8d3f21] underline"
        >
          Ver mis obras en Creator Studio
        </Link>
      )}
    </div>
  );
}
