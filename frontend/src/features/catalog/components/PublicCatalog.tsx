"use client";

import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type CatalogWork = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  composer: string;
  instrument: string;
  level: string;
  accessTier: string;
  tags: Array<{ tag: { id: string; name: string } }>;
  license: { name: string } | null;
  editions: Array<{ id: string; title: string; instrument: string; accessTier: string }>;
};

export default function PublicCatalog() {
  const [works, setWorks] = useState<CatalogWork[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoriteBusy, setFavoriteBusy] = useState("");

  async function search(value: string) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/catalog/works" + (value ? "?query=" + encodeURIComponent(value) : ""), { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "No se pudo cargar el catalogo.");
      setWorks(payload.works ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo cargar el catalogo.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/favorites").then(async (response) => response.ok ? response.json() : null).then((data) => {
      if (active && data) setFavorites(data.works.map((work: { id: string }) => work.id));
    }).catch(() => {});
    fetch("/api/catalog/works", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "No se pudo cargar el catalogo.");
        if (active) setWorks(payload.works ?? []);
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : "No se pudo cargar el catalogo.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function toggleFavorite(id: string) {
    setFavoriteBusy(id);
    setError("");
    const selected = favorites.includes(id);
    try {
      const response = await fetch("/api/favorites", { method: selected ? "DELETE" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workId: id }) });
      if (response.status === 401) throw new Error("Inicia sesion para guardar favoritos.");
      if (!response.ok) throw new Error("No se pudo actualizar favoritos.");
      setFavorites((current) => selected ? current.filter((item) => item !== id) : [...current, id]);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "No se pudo actualizar favoritos."); }
    finally { setFavoriteBusy(""); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void search(query.trim());
  }

  return (
    <>
      <form onSubmit={submit} className="mt-8 flex max-w-2xl gap-2">
        <label className="relative flex-1">
          <span className="sr-only">Buscar en el catalogo</span>
          <SearchRoundedIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8d3f21]" fontSize="small" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Titulo, compositor o instrumento" className="h-12 w-full rounded-md border border-[#d8c8bc] bg-white pl-12 pr-4 outline-none focus:border-[#8d3f21]" />
        </label>
        <button className="inline-flex items-center gap-2 rounded-md bg-[#8d3f21] px-5 text-sm font-bold text-white"><TuneRoundedIcon fontSize="small" /> Buscar</button>
      </form>

      {error ? <p className="mt-5 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p> : null}
      {loading ? <p className="mt-8 text-sm text-[#5f514c]">Consultando catalogo...</p> : null}
      {!loading && !works.length ? <p className="mt-8 border-y border-[#ead8ca] py-8 text-sm text-[#5f514c]">No hay obras publicadas con ese criterio.</p> : null}

      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {works.map((work) => (
          <article key={work.id} className="rounded-lg border border-[#ead8ca] bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <span className="rounded-full bg-[#f7ece4] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8d3f21]">Partitura interactiva</span>
              <span className="rounded-full border border-[#d8c8bc] px-2.5 py-1 text-[10px] font-bold uppercase text-[#68574f]">{work.accessTier}</span>
            </div>
            <h2 className="mt-4 font-serif text-2xl font-bold">{work.title}</h2>
            <p className="mt-1 text-sm font-semibold text-[#8d3f21]">{work.composer}</p>
            <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#5f514c]">{work.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold text-[#68574f]">
              <span className="rounded-md bg-[#f7f2ed] px-2 py-1">{work.instrument}</span>
              <span className="rounded-md bg-[#f7f2ed] px-2 py-1">{work.level}</span>
              {work.tags.slice(0, 3).map(({ tag }) => <span key={tag.id} className="rounded-md bg-[#f7f2ed] px-2 py-1">{tag.name}</span>)}
            </div>
            <Link href={"/workspace/" + work.slug} className="mt-5 inline-flex w-full items-center justify-center rounded-md bg-[#201816] px-4 py-3 text-sm font-bold text-white">
              Abrir workspace
            </Link>
            <button type="button" disabled={favoriteBusy === work.id} aria-pressed={favorites.includes(work.id)} onClick={() => void toggleFavorite(work.id)} className="mt-2 w-full rounded-md border border-[#d8c8bc] px-4 py-2 text-sm font-bold text-[#8d3f21] disabled:opacity-50">{favorites.includes(work.id) ? "Quitar de favoritos" : "Guardar en favoritos"}</button>
          </article>
        ))}
      </div>
    </>
  );
}
