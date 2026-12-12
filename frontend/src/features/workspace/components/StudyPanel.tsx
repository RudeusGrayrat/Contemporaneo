"use client";

import { FormEvent, useEffect, useState } from "react";

type Note = { id: string; measureIndex: number; body: string };
type Progress = { positionMs: number; tickPosition: number; playbackSpeed: number };

export default function StudyPanel({ slug, editionId, positionMs, tickPosition, playbackSpeed, ready, onResume }: {
  slug: string; editionId: string; positionMs: number; tickPosition: number; playbackSpeed: number; ready: boolean;
  onResume: (positionMs: number, speed: number) => void;
}) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [message, setMessage] = useState("");
  const [measure, setMeasure] = useState(1);
  const [body, setBody] = useState("");
  const base = `/api/study/${encodeURIComponent(slug)}/${encodeURIComponent(editionId)}`;

  useEffect(() => {
    let active = true;
    fetch(base).then(async (r) => { if (!r.ok) throw new Error("No se pudo cargar tu estudio."); return r.json(); }).then((data) => {
      if (active) { setProgress(data.progress); setNotes(data.annotations); }
    }).catch(() => { if (active) setMessage("No se pudo cargar tu estudio."); });
    return () => { active = false; };
  }, [base]);

  async function send(path: string, method: string, data?: unknown) {
    const response = await fetch(base + path, { method, ...(data ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) } : {}) });
    if (!response.ok) throw new Error("No se pudo guardar el cambio.");
    return response.json();
  }
  async function save() {
    try { const data = await send("/progress", "PUT", { positionMs: Math.round(positionMs), tickPosition: Math.round(tickPosition), playbackSpeed }); setProgress(data.progress); setMessage("Progreso guardado."); }
    catch { setMessage("No se pudo guardar el progreso."); }
  }
  async function add(event: FormEvent) {
    event.preventDefault();
    try { const data = await send("/annotations", "POST", { measure, body }); setNotes((current) => [...current, data.annotation].sort((a, b) => a.measureIndex - b.measureIndex)); setBody(""); setMessage("Anotacion guardada."); }
    catch { setMessage("No se pudo guardar la anotacion."); }
  }
  async function remove(id: string) {
    try { await send(`/annotations/${encodeURIComponent(id)}`, "DELETE"); setNotes((current) => current.filter((note) => note.id !== id)); }
    catch { setMessage("No se pudo eliminar la anotacion."); }
  }
  return <section className="border border-[#e5dad3] bg-white p-4 text-[#392923]">
    <h2 className="font-serif text-xl font-bold">Mi estudio</h2>
    <div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={!ready} onClick={() => void save()} className="rounded bg-[#8d3f21] px-3 py-2 text-sm font-bold text-white disabled:opacity-50">Guardar progreso</button>{progress ? <button type="button" disabled={!ready} onClick={() => onResume(progress.positionMs, progress.playbackSpeed)} className="rounded border px-3 py-2 text-sm disabled:opacity-50">Retomar progreso guardado</button> : null}</div>
    <form onSubmit={add} className="mt-4 flex flex-wrap gap-2"><label className="text-sm">Compas <input type="number" min={1} max={100000} required value={measure} onChange={(e) => setMeasure(Number(e.target.value))} className="w-20 rounded border p-2" /></label><input required maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Escribe una anotacion" className="min-w-48 flex-1 rounded border p-2" /><button className="rounded border px-3 py-2 text-sm font-bold">Agregar</button></form>
    {message ? <p role="status" className="mt-2 text-sm">{message}</p> : null}
    <ul className="mt-3 space-y-2">{notes.map((note) => <li key={note.id} className="flex gap-3 text-sm"><span className="flex-1"><strong>Compas {note.measureIndex + 1}:</strong> {note.body}</span><button type="button" onClick={() => void remove(note.id)} className="text-[#8d3f21] underline">Eliminar</button></li>)}</ul>
  </section>;
}
