"use client";

import BookmarkBorderRoundedIcon from "@mui/icons-material/BookmarkBorderRounded";
import BookmarkRoundedIcon from "@mui/icons-material/BookmarkRounded";
import ChatBubbleOutlineRoundedIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import ClearRoundedIcon from "@mui/icons-material/ClearRounded";
import GraphicEqRoundedIcon from "@mui/icons-material/GraphicEqRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import MusicNoteRoundedIcon from "@mui/icons-material/MusicNoteRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import Link from "next/link";
import Image from "next/image";
import { FormEvent, useCallback, useEffect, useState,useRef } from "react";

type CatalogWork = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  composer: string;
  arranger?: string | null;
  instrument: string;
  level: string;
  tempo?: number | null;
  musicalKey?: string | null;
  timeSignature?: string | null;
  accessTier: string;
  priceCents?: number | null;
  youtubeUrl?: string | null;
  owner?: { username: string; displayName: string };
  tags: Array<{ tag: { id: string; slug?: string; name: string } }>;
  license: { name: string } | null;
  editions: Array<{
    id: string;
    title: string;
    instrument: string;
    accessTier: string;
    parts?: Array<{ id: string; name: string; measureCount: number; supportsTablature: boolean }>;
  }>;
  _count?: { favorites: number; comments: number };
};

type CatalogMetadata = {
  instruments: Array<{ id: string; slug: string; name: string }>;
  tags: Array<{ id: string; slug: string; name: string }>;
};

const levelLabels: Record<string, string> = {
  beginner: "Inicial",
  intermediate: "Intermedio",
  advanced: "Avanzado",
  virtuoso: "Virtuoso",
  professional: "Profesional",
};

const accessLabels: Record<string, { label: string; badge: string }> = {
  free: {
    label: "Acceso libre",
    badge: "border-[#b8d4be] bg-[#edf7ef] text-[#315f56]",
  },
  premium: {
    label: "Membresía",
    badge: "border-[#dfc0ab] bg-[#fbf0e8] text-[#8d3f21]",
  },
  mixed: {
    label: "Edición mixta",
    badge: "border-[#d8c8bc] bg-[#f6f1ec] text-[#5e4a41]",
  },
  single_sale: {
    label: "Compra individual",
    badge: "border-[#d6b39d] bg-[#fdf2ea] text-[#8d3f21]",
  },
};

export default function PublicCatalog() {
  const [works, setWorks] = useState<CatalogWork[]>([]);
  const [metadata, setMetadata] = useState<CatalogMetadata>({ instruments: [], tags: [] });
  const [query, setQuery] = useState("");
  const [instrument, setInstrument] = useState("");
  const [level, setLevel] = useState("");
  const [accessTier, setAccessTier] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoriteBusy, setFavoriteBusy] = useState("");

  const [filtersOpen,setFiltersOpen]=useState(false);
  const currentRequest=useRef<AbortController|null>(null);
  useEffect(()=>()=>currentRequest.current?.abort(),[]);
  const fetchCatalog = useCallback(
    async (filters: { query: string; instrument: string; level: string; accessTier: string; tag: string }) => {
      currentRequest.current?.abort();
      const request=new AbortController();
      currentRequest.current=request;
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();
        if (filters.query.trim()) params.set("query", filters.query.trim());
        if (filters.instrument) params.set("instrument", filters.instrument);
        if (filters.level) params.set("level", filters.level);
        if (filters.accessTier) params.set("accessTier", filters.accessTier);
        if (filters.tag) params.set("tag", filters.tag);
        const suffix = params.toString() ? `?${params.toString()}` : "";
        const response = await fetch(`/api/catalog/works${suffix}`, { cache: "no-store",signal:request.signal });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "No se pudo cargar el catálogo.");
        if(!request.signal.aborted)setWorks(payload.works ?? []);
      } catch (caught) {
        if(!request.signal.aborted){setWorks([]);setError(caught instanceof Error ? caught.message : "No se pudo cargar el catálogo.");}
      } finally {
        if(!request.signal.aborted)setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;
    fetch("/api/favorites")
      .then(async (r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.works) setFavorites(data.works.map((w: { id: string }) => w.id));
      })
      .catch(() => {});

    fetch("/api/catalog/metadata")
      .then(async (r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) {
          setMetadata({
            instruments: data.instruments ?? [],
            tags: data.tags ?? [],
          });
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const pending = window.setTimeout(()=>void fetchCatalog({query,instrument,level,accessTier,tag:selectedTag}),query.trim()?250:0);
    return ()=>clearTimeout(pending);
  }, [query,instrument,level,accessTier,selectedTag,fetchCatalog]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void fetchCatalog({ query, instrument, level, accessTier, tag: selectedTag });
  }

  function clearFilters() {
    setQuery("");
    setInstrument("");
    setLevel("");
    setAccessTier("");
    setSelectedTag("");

  }

  async function toggleFavorite(id: string) {
    setFavoriteBusy(id);
    setError("");
    const selected = favorites.includes(id);
    try {
      const response = await fetch("/api/favorites", {
        method: selected ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workId: id }),
      });
      if (response.status === 401) throw new Error("Inicia sesión para guardar obras en tu atril de favoritos.");
      if (!response.ok) throw new Error("No se pudo actualizar favoritos.");
      setFavorites((current) => (selected ? current.filter((item) => item !== id) : [...current, id]));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo actualizar favoritos.");
    } finally {
      setFavoriteBusy("");
    }
  }

  const hasActiveFilters = Boolean(query.trim() || instrument || level || accessTier || selectedTag);

  return (
    <div className="mt-7 space-y-6">
      <div className="ct-library rounded-2xl border border-[#e6d5c8] bg-white/90 p-3 shadow-[0_14px_40px_rgba(84,45,26,0.06)] backdrop-blur sm:p-7">
        <form data-expanded={filtersOpen} onSubmit={submitSearch} className="grid gap-3 lg:grid-cols-[1.6fr_1fr_0.9fr_0.9fr_auto]">
          <label className="relative block">
            <span className="sr-only">Buscar obra, compositor o instrumento</span>
            <SearchRoundedIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8d3f21]" fontSize="small" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar obra, compositor o instrumento"
              className="h-12 w-full rounded-xl border border-[#dfd0c5] bg-[#fffdfb] pl-11 pr-4 text-sm text-[#201816] outline-none transition placeholder:text-[#746356] focus:border-[#8d3f21] focus:bg-white focus:ring-2 focus:ring-[#8d3f21]/10"
            />
          </label>

          <label className="block">
            <span className="sr-only">Instrumento</span>
            <select
              value={instrument}
              onChange={(e) => setInstrument(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#dfd0c5] bg-[#fffdfb] px-3.5 text-sm font-medium text-[#3b2c26] outline-none transition focus:border-[#8d3f21]"
            >
              <option value="">Todos los instrumentos</option>
              {metadata.instruments.map((item) => (
                <option key={item.id} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="sr-only">Nivel</span>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#dfd0c5] bg-[#fffdfb] px-3.5 text-sm font-medium text-[#3b2c26] outline-none transition focus:border-[#8d3f21]"
            >
              <option value="">Cualquier nivel</option>
              <option value="beginner">Inicial</option>
              <option value="intermediate">Intermedio</option>
              <option value="advanced">Avanzado</option>
              <option value="virtuoso">Virtuoso</option>
            </select>
          </label>

          <label className="block">
            <span className="sr-only">Tipo de acceso</span>
            <select
              value={accessTier}
              onChange={(e) => setAccessTier(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#dfd0c5] bg-[#fffdfb] px-3.5 text-sm font-medium text-[#3b2c26] outline-none transition focus:border-[#8d3f21]"
            >
              <option value="">Todo el catálogo</option>
              <option value="free">Acceso libre</option>
              <option value="premium">Membresía Plus / Pro</option>
              <option value="single_sale">Venta individual</option>
              <option value="mixed">Edición mixta</option>
            </select>
          </label>

          <button
            type="submit"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#8d3f21] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#733217]"
          >
            <SearchRoundedIcon fontSize="small" />
            Buscar
          </button>
          <button type="button" className="flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-[#8d3f21] lg:hidden" aria-expanded={filtersOpen} onClick={()=>setFiltersOpen(!filtersOpen)}><TuneRoundedIcon fontSize="small"/>{filtersOpen?"Ocultar filtros":"Filtros"}{[instrument,level,accessTier,selectedTag].filter(Boolean).length>0?" · "+[instrument,level,accessTier,selectedTag].filter(Boolean).length:""}</button>
        </form>

        {metadata.tags.length > 0 || hasActiveFilters ? (
          <div className={(filtersOpen?"flex":"hidden lg:flex")+" mt-4 flex-wrap items-center gap-2 border-t border-[#f0e4db] pt-4"}>
            <span className="mr-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#8b6f60]">Colecciones:</span>
            {metadata.tags.slice(0, 10).map((tag) => {
              const active = selectedTag === tag.slug || selectedTag === tag.name;
              return (
                <button aria-pressed={active}
                  key={tag.id}
                  type="button"
                  onClick={() => setSelectedTag(active ? "" : tag.slug || tag.name)}
                  className={
                    "rounded-full border px-3 py-1 text-xs font-semibold transition " +
                    (active
                      ? "border-[#8d3f21] bg-[#8d3f21] text-white"
                      : "border-[#e6d7cc] bg-[#fffaf6] text-[#66534a] hover:border-[#c89278] hover:text-[#8d3f21]")
                  }
                >
                  #{tag.name}
                </button>
              );
            })}
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold text-[#8d3f21] hover:bg-[#f7ece4]"
              >
                <ClearRoundedIcon sx={{ fontSize: 15 }} />
                Restablecer filtros
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#6f5d54]">
        <span>
          {loading
            ? "Consultando ediciones publicadas..."
            : `${works.length} ${works.length === 1 ? "obra publicada disponible" : "obras publicadas disponibles"}`}
        </span>
        <Link className="text-[#8d3f21] hover:underline" href="/comunidad">Conocer a los creadores →</Link>
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((placeholder) => (
            <div key={placeholder} className="h-80 animate-pulse rounded-3xl border border-[#ead8ca] bg-white/70 p-6" />
          ))}
        </div>
      ) : null}

      {!loading && !error && !works.length ? (
        <div className="rounded-3xl border border-[#ead8ca] bg-white/85 p-12 text-center shadow-sm">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#f7ece4] text-[#8d3f21]">
            <MusicNoteRoundedIcon />
          </span>
          <h2 className="mt-4 font-serif text-2xl font-bold text-[#201816]">Sin coincidencias en el catálogo</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#68574f]">
            No encontramos obras publicadas con la combinación actual de búsqueda o filtros.
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-[#8d3f21] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#733217]"
            >
              Ver todo el catálogo
            </button>
          ) : null}
        </div>
      ) : null}

      {!loading && works.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {works.map((work) => {
            const isFav = favorites.includes(work.id);
            const accessInfo = accessLabels[work.accessTier] ?? {
              label: work.accessTier,
              badge: "border-[#d8c8bc] bg-[#f7f2ed] text-[#68574f]",
            };
            const primaryParts = work.editions[0]?.parts ?? [];
            const measureCount = primaryParts.length
              ? Math.max(...primaryParts.map((part) => part.measureCount))
              : 0;
            const supportsTab = primaryParts.some((part) => part.supportsTablature);

            return (
              <article
                key={work.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#e7d6c9] bg-white p-6 shadow-[0_10px_30px_rgba(64,38,24,0.05)] transition duration-200 hover:-translate-y-0.5 hover:border-[#cfa288] hover:shadow-[0_18px_42px_rgba(95,48,25,0.10)]"
              >
                <div>
                  <div className="relative -mx-6 -mt-6 mb-5 h-36 overflow-hidden bg-[#f6efe6]">
                    <Image fill sizes="(max-width:768px) 100vw,(max-width:1280px) 50vw,385px" src={/guitarra/i.test(work.instrument)?"/estudio-guitarra.webp":/piano/i.test(work.instrument)?"/tocando_piano.jpeg":work.slug==="aurora-de-cristal"?"/violin_contemporaneo.png":"/imagenPartitura.jpeg"} alt="" className="object-cover object-[75%_54%]"/>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={"inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] " + accessInfo.badge}>
                        {accessInfo.label}
                      </span>
                      {work.priceCents ? (
                        <span className="rounded-full border border-[#e3c7b5] bg-white px-2.5 py-1 text-[11px] font-bold text-[#8d3f21]">
                          ${(work.priceCents / 100).toFixed(2)} USD
                        </span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      disabled={favoriteBusy === work.id}
                      aria-pressed={isFav}
                      aria-label={isFav ? `Quitar ${work.title} de favoritos` : `Guardar ${work.title} en favoritos`}
                      title={isFav ? "Quitar de favoritos" : "Guardar en tu atril"}
                      onClick={() => void toggleFavorite(work.id)}
                      className={
                        "grid h-11 w-11 shrink-0 place-items-center rounded-full border transition disabled:opacity-45 " +
                        (isFav
                          ? "border-[#8d3f21] bg-[#8d3f21] text-white"
                          : "border-[#e6d6ca] bg-[#fffaf6] text-[#8d3f21] hover:border-[#8d3f21] hover:bg-[#f7ece4]")
                      }
                    >
                      {isFav ? <BookmarkRoundedIcon sx={{ fontSize: 18 }} /> : <BookmarkBorderRoundedIcon sx={{ fontSize: 18 }} />}
                    </button>
                  </div>

                  <Link href={`/obra/${work.slug}`} className="mt-4 block">
                    <h2 className="font-serif text-2xl font-bold leading-snug text-[#201816] transition group-hover:text-[#8d3f21]">
                      {work.title}
                    </h2>
                  </Link>
                  <p className="mt-1 text-sm font-semibold text-[#8d3f21]">
                    {work.composer}
                    {work.arranger ? <span className="font-normal text-[#7a675e]"> · Arr. {work.arranger}</span> : null}
                  </p>

                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#5f514c]">{work.summary}</p>

                  <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-semibold text-[#5b4940]">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#f6eee8] px-2.5 py-1 text-[#7d381d]">
                      <GraphicEqRoundedIcon sx={{ fontSize: 14 }} />
                      {work.instrument}
                    </span>
                    <span className="rounded-lg bg-[#f7f2ed] px-2.5 py-1">
                      {levelLabels[work.level] ?? work.level}
                    </span>
                    {measureCount > 0 ? (
                      <span className="rounded-lg bg-[#f7f2ed] px-2.5 py-1">{measureCount} compases</span>
                    ) : null}
                    {primaryParts.length > 1 ? (
                      <span className="rounded-lg bg-[#f7f2ed] px-2.5 py-1">{primaryParts.length} pistas</span>
                    ) : null}
                    {supportsTab ? (
                      <span className="rounded-lg border border-[#e3cfc1] bg-[#fff9f4] px-2.5 py-1 text-[#8d3f21]">
                        Partitura + Tab
                      </span>
                    ) : null}
                  </div>

                  {work.tags.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {work.tags.slice(0, 3).map(({ tag }) => (
                        <span key={tag.id} className="text-[11px] font-medium text-[#867167]">
                          #{tag.name}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="mt-6 border-t border-[#f0e4db] pt-4">
                  <div className="mb-3 flex items-center justify-between text-xs text-[#7d6a60]">
                    <span>
                      {work.editions.length} {work.editions.length === 1 ? "edición verificada" : "ediciones verificadas"}
                    </span>
                    <span className="inline-flex items-center gap-3">
                      <span className="inline-flex items-center gap-1" title="Comentarios">
                        <ChatBubbleOutlineRoundedIcon sx={{ fontSize: 14 }} />
                        {work._count?.comments ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1" title="Guardados">
                        <BookmarkBorderRoundedIcon sx={{ fontSize: 14 }} />
                        {work._count?.favorites ?? 0}
                      </span>
                    </span>
                  </div>

                  <div className="grid grid-cols-[1fr_auto] gap-2">
                    <Link
                      href={`/workspace/${work.slug}`}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#201816] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#8d3f21]"
                    >
                      <PlayArrowRoundedIcon fontSize="small" />
                      Abrir estudio
                    </Link>
                    <Link
                      href={`/obra/${work.slug}`}
                      title="Ver ficha editorial, ediciones y comentarios"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#dfd0c5] bg-[#fffaf6] px-3.5 py-3 text-xs font-bold text-[#5e4940] transition hover:border-[#8d3f21] hover:text-[#8d3f21]"
                    >
                      <MenuBookRoundedIcon sx={{ fontSize: 16 }} />
                      Ficha
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
