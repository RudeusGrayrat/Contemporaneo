"use client";

import BookmarkAddedOutlinedIcon from "@mui/icons-material/BookmarkAddedOutlined";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import LoopRoundedIcon from "@mui/icons-material/LoopRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import { FormEvent, useEffect, useState } from "react";

type Note = { id: string; measureIndex: number; body: string };
type Progress = { positionMs: number; tickPosition: number; playbackSpeed: number };
type SavedLoop = { id: string; label: string; startTick: number; endTick: number };

export default function StudyPanel({
  slug,
  editionId,
  positionMs,
  tickPosition,
  endTick,
  loopStartTick,
  loopEndTick,
  playbackSpeed,
  ready,
  onResume,
  onApplyLoop,
  onClearLoop,
}: {
  slug: string;
  editionId: string;
  positionMs: number;
  tickPosition: number;
  endTick: number;
  loopStartTick: number | null;
  loopEndTick: number | null;
  playbackSpeed: number;
  ready: boolean;
  onResume: (positionMs: number, speed: number) => void;
  onApplyLoop: (startTick: number, endTick: number) => void;
  onClearLoop: () => void;
}) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loops, setLoops] = useState<SavedLoop[]>([]);
  const [message, setMessage] = useState("");
  const [measure, setMeasure] = useState(1);
  const [body, setBody] = useState("");
  const [loopLabel, setLoopLabel] = useState("");
  const [pointA, setPointA] = useState<number | null>(null);
  const [pointB, setPointB] = useState<number | null>(null);

  const base = `/api/study/${encodeURIComponent(slug)}/${encodeURIComponent(editionId)}`;

  useEffect(() => {
    let active = true;
    fetch(base)
      .then(async (r) => {
        if (!r.ok) throw new Error("No se pudo cargar tu estudio.");
        return r.json();
      })
      .then((data) => {
        if (active) {
          setProgress(data.progress ?? null);
          setNotes(data.annotations ?? []);
          setLoops(data.loops ?? []);
        }
      })
      .catch(() => {
        if (active) setMessage("No se pudo cargar tu estudio.");
      });
    return () => {
      active = false;
    };
  }, [base]);

  async function send(path: string, method: string, data?: unknown) {
    const response = await fetch(base + path, {
      method,
      ...(data ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) } : {}),
    });
    if (!response.ok) throw new Error("No se pudo guardar el cambio.");
    return response.json();
  }

  async function saveProgress() {
    try {
      const data = await send("/progress", "PUT", {
        positionMs: Math.round(positionMs),
        tickPosition: Math.round(tickPosition),
        playbackSpeed,
      });
      setProgress(data.progress);
      setMessage("Progreso sincronizado en tu cuenta.");
    } catch {
      setMessage("No se pudo guardar el progreso.");
    }
  }

  async function addNote(event: FormEvent) {
    event.preventDefault();
    try {
      const data = await send("/annotations", "POST", { measure, body });
      setNotes((current) => [...current, data.annotation].sort((a, b) => a.measureIndex - b.measureIndex));
      setBody("");
      setMessage("Anotación guardada.");
    } catch {
      setMessage("No se pudo guardar la anotación.");
    }
  }

  async function removeNote(id: string) {
    try {
      await send(`/annotations/${encodeURIComponent(id)}`, "DELETE");
      setNotes((current) => current.filter((note) => note.id !== id));
    } catch {
      setMessage("No se pudo eliminar la anotación.");
    }
  }

  const effectiveStart = loopStartTick ?? pointA;
  const effectiveEnd = loopEndTick ?? pointB;

  async function saveLoop(event: FormEvent) {
    event.preventDefault();
    const start = effectiveStart ?? 0;
    const end = effectiveEnd ?? Math.max(start + 960, Math.min(endTick || 3840, start + 3840));
    if (end <= start) {
      setMessage("Marca primero un rango válido (arrastra sobre los compases o marca A y B).");
      return;
    }
    try {
      const label = loopLabel.trim() || `Pasaje #${loops.length + 1}`;
      const data = await send("/loops", "POST", {
        label,
        startTick: Math.round(start),
        endTick: Math.round(end),
      });
      setLoops((current) => [...current, data.loop]);
      setLoopLabel("");
      onApplyLoop(data.loop.startTick, data.loop.endTick);
      setMessage(`Loop "${data.loop.label}" guardado y activado.`);
    } catch {
      setMessage("No se pudo guardar el loop.");
    }
  }

  async function removeLoop(id: string) {
    try {
      await send(`/loops/${encodeURIComponent(id)}`, "DELETE");
      setLoops((current) => current.filter((loop) => loop.id !== id));
    } catch {
      setMessage("No se pudo eliminar el loop.");
    }
  }

  return (
    <section className="mb-3 rounded-xl border border-[#e5dad3] bg-[#fffdfb] p-4 text-[#392923]">
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-3 border-b border-[#efe4dc] pb-4 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-4">
          <div className="flex items-center gap-2">
            <BookmarkAddedOutlinedIcon fontSize="small" className="text-[#8d3f21]" />
            <h3 className="font-serif text-base font-bold">Continuidad de práctica</h3>
          </div>
          <p className="text-xs leading-5 text-[#75645c]">
            Guarda el instante exacto y la velocidad de estudio de esta edición.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!ready}
              onClick={() => void saveProgress()}
              className="rounded-lg bg-[#8d3f21] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#733217] disabled:opacity-50"
            >
              Guardar posición actual
            </button>
            {progress ? (
              <button
                type="button"
                disabled={!ready}
                onClick={() => onResume(progress.positionMs, progress.playbackSpeed)}
                className="rounded-lg border border-[#d8c8bc] bg-white px-3.5 py-2 text-xs font-bold text-[#6e5143] transition hover:border-[#8d3f21] hover:text-[#8d3f21] disabled:opacity-50"
              >
                Retomar ({Math.round(progress.playbackSpeed * 100)}%)
              </button>
            ) : null}
          </div>
          {message ? <p role="status" className="text-xs font-semibold text-[#8d3f21]">{message}</p> : null}
        </div>

        <div className="space-y-3 border-b border-[#efe4dc] pb-4 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <LoopRoundedIcon fontSize="small" className="text-[#8d3f21]" />
              <h3 className="font-serif text-base font-bold">Loops de repetición A–B</h3>
            </div>
            {(loopStartTick !== null || pointA !== null) ? (
              <button
                type="button"
                onClick={() => {
                  setPointA(null);
                  setPointB(null);
                  onClearLoop();
                }}
                className="text-[11px] font-bold text-[#8d3f21] hover:underline"
              >
                Limpiar rango
              </button>
            ) : null}
          </div>
          <p className="text-xs leading-5 text-[#75645c]">
            {loopStartTick !== null && loopEndTick !== null
              ? `Selección activa en partitura (ticks ${loopStartTick} – ${loopEndTick}).`
              : "Arrastra sobre los compases en la partitura o marca los puntos A y B mientras escuchas."}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={!ready}
              onClick={() => setPointA(Math.round(tickPosition))}
              className="rounded-md border border-[#dfd1c8] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#5e483e] hover:border-[#8d3f21]"
            >
              Marcar A ({pointA ?? Math.round(tickPosition)})
            </button>
            <button
              type="button"
              disabled={!ready}
              onClick={() => {
                const nextB = Math.round(tickPosition);
                setPointB(nextB);
                const start = pointA ?? 0;
                if (nextB > start) onApplyLoop(start, nextB);
              }}
              className="rounded-md border border-[#dfd1c8] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#5e483e] hover:border-[#8d3f21]"
            >
              Marcar B {pointB !== null ? `(${pointB})` : ""}
            </button>
          </div>
          <form onSubmit={saveLoop} className="flex gap-2">
            <input
              value={loopLabel}
              maxLength={120}
              onChange={(e) => setLoopLabel(e.target.value)}
              placeholder="Nombre del pasaje (ej. Cadencia)"
              className="h-9 min-w-0 flex-1 rounded-lg border border-[#d8c8bc] px-2.5 text-xs outline-none focus:border-[#8d3f21]"
            />
            <button
              type="submit"
              disabled={!ready}
              className="rounded-lg bg-[#201816] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40"
            >
              Guardar loop
            </button>
          </form>
          {loops.length ? (
            <ul className="max-h-28 space-y-1.5 overflow-y-auto pt-1">
              {loops.map((loop) => (
                <li key={loop.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#faf4ef] px-2.5 py-1.5 text-xs">
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onApplyLoop(loop.startTick, loop.endTick)}
                    className="inline-flex min-w-0 flex-1 items-center gap-1.5 text-left font-semibold text-[#30231e] hover:text-[#8d3f21]"
                  >
                    <PlayArrowRoundedIcon sx={{ fontSize: 15 }} className="text-[#8d3f21]" />
                    <span className="truncate">{loop.label}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeLoop(loop.id)}
                    aria-label={`Eliminar loop ${loop.label}`}
                    className="text-[#9a4525] hover:text-red-700"
                  >
                    <DeleteOutlineRoundedIcon sx={{ fontSize: 16 }} />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="space-y-3">
          <h3 className="font-serif text-base font-bold">Anotaciones por compás</h3>
          <form onSubmit={addNote} className="flex flex-wrap gap-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold">
              Compás
              <input
                type="number"
                min={1}
                max={100000}
                required
                value={measure}
                onChange={(e) => setMeasure(Number(e.target.value))}
                className="h-9 w-16 rounded-lg border border-[#d8c8bc] px-2 text-xs outline-none focus:border-[#8d3f21]"
              />
            </label>
            <input
              required
              maxLength={2000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Digitación, fraseo o dinámica..."
              className="h-9 min-w-36 flex-1 rounded-lg border border-[#d8c8bc] px-2.5 text-xs outline-none focus:border-[#8d3f21]"
            />
            <button className="rounded-lg border border-[#c89278] bg-[#fff8f3] px-3 py-1.5 text-xs font-bold text-[#8d3f21] hover:bg-[#f7ece4]">
              Anotar
            </button>
          </form>
          {notes.length ? (
            <ul className="max-h-28 space-y-1.5 overflow-y-auto">
              {notes.map((note) => (
                <li key={note.id} className="flex items-start justify-between gap-2 rounded-lg bg-[#faf4ef] px-2.5 py-1.5 text-xs">
                  <span className="min-w-0 flex-1">
                    <strong className="text-[#8d3f21]">c. {note.measureIndex + 1}:</strong> {note.body}
                  </span>
                  <button
                    type="button"
                    onClick={() => void removeNote(note.id)}
                    aria-label="Eliminar anotación"
                    className="text-[#9a4525] hover:text-red-700"
                  >
                    <DeleteOutlineRoundedIcon sx={{ fontSize: 16 }} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#8a776e]">Aún no tienes notas escritas en esta edición.</p>
          )}
        </div>
      </div>
    </section>
  );
}
