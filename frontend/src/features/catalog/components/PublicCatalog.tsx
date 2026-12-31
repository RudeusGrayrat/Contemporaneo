"use client";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import BookmarkBorderRoundedIcon from "@mui/icons-material/BookmarkBorderRounded";
import BookmarkRoundedIcon from "@mui/icons-material/BookmarkRounded";
import ClearRoundedIcon from "@mui/icons-material/ClearRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import FormatListBulletedRoundedIcon from "@mui/icons-material/FormatListBulletedRounded";
import GridViewRoundedIcon from "@mui/icons-material/GridViewRounded";
import MusicNoteRoundedIcon from "@mui/icons-material/MusicNoteRounded";
import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  formatAccessTier,
  formatComposer,
  formatInstrument,
  formatLevel,
  formatMusicalKey,
  formatPriceUsd,
  formatWorkTitle,
  getUrtextCoverTheme,
} from "../catalogHelpers";
import { catalogPreviewAudio, type PreviewAudioState } from "../previewAudio";
import styles from "./catalog.module.css";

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
  owner?: { username: string; displayName: string };
  tags: Array<{ tag: { id: string; slug?: string; name: string } }>;
  editions: Array<{
    id: string;
    title: string;
    instrument: string;
    accessTier: string;
    parts?: Array<{ id: string; name: string; measureCount: number; supportsTablature: boolean }>;
  }>;
};

type CatalogPagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

type ViewMode = "grid" | "list";

const PAGE_SIZE = 12;

function parsePageParam(raw: string | null): number {
  const parsed = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

function buildPageItems(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages = new Set<number>([1, total, current - 1, current, current + 1]);
  const sorted = Array.from(pages)
    .filter((n) => n >= 1 && n <= total)
    .sort((a, b) => a - b);
  const items: Array<number | "ellipsis"> = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      items.push("ellipsis");
    }
    items.push(sorted[i]);
  }
  return items;
}

const INSTRUMENT_CHIPS = [
  { label: "Todos", value: "" },
  { label: "Piano", value: "Piano" },
  { label: "Guitarra", value: "Guitarra" },
  { label: "Cuerdas", value: "Cuerdas" },
  { label: "Vientos", value: "Vientos" },
  { label: "Cámara", value: "Cámara" },
] as const;

function normalizeChipValue(raw: string): string {
  const key = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  if (!key) return "";
  if (key === "ensamble") return "Cámara";
  const found = INSTRUMENT_CHIPS.find(
    (c) =>
      c.value &&
      c.value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") === key,
  );
  return found ? found.value : raw;
}

function getWorkStats(work: CatalogWork) {
  const primaryParts = work.editions[0]?.parts ?? [];
  const measureCount = primaryParts.length
    ? Math.max(...primaryParts.map((part) => part.measureCount))
    : 0;
  const partCount = primaryParts.length;
  return { measureCount, partCount };
}

export default function PublicCatalog() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const initialQuery = searchParams.get("q") ?? searchParams.get("query") ?? "";
  const initialInstrument = normalizeChipValue(
    searchParams.get("instrumento") ?? searchParams.get("instrument") ?? "",
  );
  const initialLevel = searchParams.get("nivel") ?? searchParams.get("level") ?? "";
  const initialAccess = searchParams.get("acceso") ?? searchParams.get("accessTier") ?? "";
  const initialTag = searchParams.get("tag") ?? "";
  const initialView: ViewMode = searchParams.get("vista") === "lista" ? "list" : "grid";
  const initialPage = parsePageParam(searchParams.get("pagina") ?? searchParams.get("page"));

  const [works, setWorks] = useState<CatalogWork[]>([]);
  const [query, setQuery] = useState(initialQuery);
  const [instrument, setInstrument] = useState(initialInstrument);
  const [level, setLevel] = useState(initialLevel);
  const [accessTier, setAccessTier] = useState(initialAccess);
  const [tag, setTag] = useState(initialTag);
  const [viewMode, setViewMode] = useState<ViewMode>(initialView);
  const [page, setPage] = useState<number>(initialPage);
  const [pagination, setPagination] = useState<CatalogPagination>({
    page: initialPage,
    pageSize: PAGE_SIZE,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoriteBusy, setFavoriteBusy] = useState("");
  const [preview, setPreview] = useState<PreviewAudioState>({
    slug: null,
    status: "idle",
    error: null,
  });

  const currentRequest = useRef<AbortController | null>(null);
  const lastUrlRef = useRef<string>("");

  // Sincronizar si la URL cambia externamente (por ejemplo clic en chips del navbar/landing o botón Atrás)
  useEffect(() => {
    const urlStr = searchParams.toString();
    if (urlStr === lastUrlRef.current) return;
    lastUrlRef.current = urlStr;
    setQuery(searchParams.get("q") ?? searchParams.get("query") ?? "");
    setInstrument(
      normalizeChipValue(searchParams.get("instrumento") ?? searchParams.get("instrument") ?? ""),
    );
    setLevel(searchParams.get("nivel") ?? searchParams.get("level") ?? "");
    setAccessTier(searchParams.get("acceso") ?? searchParams.get("accessTier") ?? "");
    setTag(searchParams.get("tag") ?? "");
    setViewMode(searchParams.get("vista") === "lista" ? "list" : "grid");
    setPage(parsePageParam(searchParams.get("pagina") ?? searchParams.get("page")));
  }, [searchParams]);

  // Actualizar URL de forma silenciosa al cambiar filtros, vista o página
  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (instrument) params.set("instrumento", instrument);
    if (level) params.set("nivel", level);
    if (accessTier) params.set("acceso", accessTier);
    if (tag) params.set("tag", tag);
    if (viewMode === "list") params.set("vista", "lista");
    if (page > 1) params.set("pagina", String(page));
    const nextStr = params.toString();
    if (nextStr !== lastUrlRef.current) {
      lastUrlRef.current = nextStr;
      router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, { scroll: false });
    }
  }, [accessTier, instrument, level, page, pathname, query, router, tag, viewMode]);

  useEffect(() => {
    const unsubscribe = catalogPreviewAudio.subscribe(setPreview);
    return () => {
      unsubscribe();
      catalogPreviewAudio.stop();
      currentRequest.current?.abort();
    };
  }, []);

  const fetchCatalog = useCallback(
    async (filters: {
      query: string;
      instrument: string;
      level: string;
      accessTier: string;
      tag: string;
      page: number;
    }) => {
      currentRequest.current?.abort();
      const request = new AbortController();
      currentRequest.current = request;
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();
        if (filters.query.trim()) params.set("query", filters.query.trim());
        if (filters.instrument) params.set("instrument", filters.instrument);
        if (filters.level) params.set("level", filters.level);
        if (filters.accessTier) params.set("accessTier", filters.accessTier);
        if (filters.tag) params.set("tag", filters.tag);
        params.set("page", String(filters.page));
        params.set("pageSize", String(PAGE_SIZE));
        const suffix = params.toString() ? `?${params.toString()}` : "";
        const response = await fetch(`/api/catalog/works${suffix}`, {
          cache: "no-store",
          signal: request.signal,
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "No se pudo cargar el catálogo.");
        if (!request.signal.aborted) {
          const nextWorks: CatalogWork[] = payload.works ?? [];
          setWorks(nextWorks);
          if (payload.pagination) {
            const nextPagination = payload.pagination as CatalogPagination;
            setPagination(nextPagination);
            if (nextPagination.page !== filters.page) {
              setPage(nextPagination.page);
            }
          } else {
            setPagination({
              page: 1,
              pageSize: PAGE_SIZE,
              total: nextWorks.length,
              totalPages: 1,
              hasNext: false,
              hasPrev: false,
            });
          }
        }
      } catch (caught) {
        if (!request.signal.aborted) {
          setWorks([]);
          setPagination({
            page: 1,
            pageSize: PAGE_SIZE,
            total: 0,
            totalPages: 1,
            hasNext: false,
            hasPrev: false,
          });
          setError(caught instanceof Error ? caught.message : "No se pudo cargar el catálogo.");
        }
      } finally {
        if (!request.signal.aborted) setLoading(false);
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
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const delay = query.trim() ? 220 : 0;
    const timer = window.setTimeout(
      () => void fetchCatalog({ query, instrument, level, accessTier, tag, page }),
      delay,
    );
    return () => window.clearTimeout(timer);
  }, [accessTier, fetchCatalog, instrument, level, page, query, tag]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (page !== 1) {
      setPage(1);
      return;
    }
    void fetchCatalog({ query, instrument, level, accessTier, tag, page: 1 });
  }

  function clearFilters() {
    setQuery("");
    setInstrument("");
    setLevel("");
    setAccessTier("");
    setTag("");
    setPage(1);
  }

  function goToPage(nextPage: number) {
    const clamped = Math.max(1, Math.min(pagination.totalPages, nextPage));
    if (clamped === page) return;
    setPage(clamped);
    window.scrollTo({ top: 0, behavior: "smooth" });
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
      if (response.status === 401) {
        throw new Error("Inicia sesión para guardar obras en tu biblioteca personal.");
      }
      if (!response.ok) throw new Error("No se pudo actualizar favoritos.");
      setFavorites((current) =>
        selected ? current.filter((item) => item !== id) : [...current, id],
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo actualizar favoritos.");
    } finally {
      setFavoriteBusy("");
    }
  }

  const hasActiveFilters = Boolean(query.trim() || instrument || level || accessTier || tag);
  const activeFilterCount = [instrument, level, accessTier].filter(Boolean).length;

  // Obra destacada arriba solo en la página 1 sin filtros; la estantería 4x3 muestra la página actual
  const { featuredWork, gridWorks } = useMemo(() => {
    if (hasActiveFilters || page !== 1 || works.length < 4 || viewMode === "list") {
      return { featuredWork: null, gridWorks: works };
    }
    const preferred =
      works.find((w) => w.slug === "aurora-de-cristal") ?? works[0];
    return {
      featuredWork: preferred,
      gridWorks: works,
    };
  }, [hasActiveFilters, page, viewMode, works]);

  const totalWorks = pagination.total || works.length;
  const pageStart = (pagination.page - 1) * pagination.pageSize + 1;
  const pageEnd = (pagination.page - 1) * pagination.pageSize + works.length;
  const pageItems = useMemo(
    () => buildPageItems(pagination.page, pagination.totalPages),
    [pagination.page, pagination.totalPages],
  );

  return (
    <div className="mt-6 space-y-8">
      <div className="space-y-2.5">
        <form onSubmit={submitSearch} className={styles.catalogToolbar} role="search">
          <div className={styles.searchShell}>
            <SearchRoundedIcon className="shrink-0 text-[#933a20]" sx={{ fontSize: 19 }} />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Buscar obra o compositor…"
              aria-label="Buscar obra, compositor o instrumento"
              className={styles.searchInput}
            />
            {query ? (
              <button
                type="button"
                aria-label="Borrar búsqueda"
                onClick={() => {
                  setQuery("");
                  setPage(1);
                }}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[#7f6b60] transition hover:bg-[#f2e8de] hover:text-[#933a20]"
              >
                <ClearRoundedIcon sx={{ fontSize: 16 }} />
              </button>
            ) : null}
          </div>

          <div className={styles.toolbarActions}>
            <details className={styles.filtersDisclosure}>
              <summary className={styles.filtersButton} aria-controls="catalog-filter-options">
                <TuneRoundedIcon sx={{ fontSize: 17 }} />
                <span>Filtros</span>
                {activeFilterCount > 0 ? (
                  <span className={styles.filterCount}>{activeFilterCount}</span>
                ) : null}
                <ExpandMoreRoundedIcon className={styles.filtersChevron} sx={{ fontSize: 18 }} />
              </summary>
              <div id="catalog-filter-options" className={styles.filtersPanel}>
                <div className={styles.filterFields}>
                  <label className={styles.filterField}>
                    <span>Instrumento</span>
                    <select
                      aria-label="Filtrar por instrumento"
                      value={instrument}
                      onChange={(event) => {
                        setInstrument(event.target.value);
                        setPage(1);
                      }}
                      className={styles.filterSelect}
                    >
                      {INSTRUMENT_CHIPS.map((chip) => (
                        <option key={chip.label} value={chip.value}>
                          {chip.value ? chip.label : "Todos"}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={styles.filterField}>
                    <span>Nivel</span>
                    <select
                      aria-label="Filtrar por nivel"
                      value={level}
                      onChange={(event) => {
                        setLevel(event.target.value);
                        setPage(1);
                      }}
                      className={styles.filterSelect}
                    >
                      <option value="">Todos los niveles</option>
                      <option value="beginner">Inicial</option>
                      <option value="intermediate">Intermedio</option>
                      <option value="advanced">Avanzado</option>
                      <option value="virtuoso">Virtuoso</option>
                      <option value="professional">Profesional</option>
                    </select>
                  </label>

                  <label className={styles.filterField}>
                    <span>Acceso</span>
                    <select
                      aria-label="Filtrar por acceso"
                      value={accessTier}
                      onChange={(event) => {
                        setAccessTier(event.target.value);
                        setPage(1);
                      }}
                      className={styles.filterSelect}
                    >
                      <option value="">Cualquier acceso</option>
                      <option value="free">Libre</option>
                      <option value="premium">Membresía</option>
                      <option value="single_sale">Compra individual</option>
                      <option value="mixed">Mixta</option>
                    </select>
                  </label>
                </div>

                <div className={styles.filtersFooter}>
                  <span>
                    {activeFilterCount
                      ? `${activeFilterCount} ${activeFilterCount === 1 ? "filtro activo" : "filtros activos"}`
                      : "Sin filtros seleccionados"}
                  </span>
                  {hasActiveFilters ? (
                    <button type="button" onClick={clearFilters} className={styles.clearFiltersButton}>
                      Limpiar filtros
                    </button>
                  ) : null}
                </div>
              </div>
            </details>

            <div className={styles.viewToggle} role="group" aria-label="Cambiar vista del catálogo">
              <button
                type="button"
                aria-pressed={viewMode === "grid"}
                aria-label="Vista en cuadrícula"
                onClick={() => setViewMode("grid")}
                className={`${styles.viewBtn} ${viewMode === "grid" ? styles.viewBtnActive : ""}`}
              >
                <GridViewRoundedIcon sx={{ fontSize: 16 }} />
                <span className="hidden sm:inline">Cuadrícula</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "list"}
                aria-label="Vista en lista"
                onClick={() => setViewMode("list")}
                className={`${styles.viewBtn} ${viewMode === "list" ? styles.viewBtnActive : ""}`}
              >
                <FormatListBulletedRoundedIcon sx={{ fontSize: 16 }} />
                <span className="hidden sm:inline">Lista</span>
              </button>
            </div>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[#705d53]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">
              {loading
                ? "Consultando repertorio…"
                : pagination.totalPages > 1
                  ? `Mostrando ${pageStart}–${pageEnd} de ${totalWorks} obras`
                  : `${totalWorks} ${totalWorks === 1 ? "obra disponible" : "obras disponibles"}`}
            </span>
            {tag ? (
              <button
                type="button"
                onClick={() => {
                  setTag("");
                  setPage(1);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-[#d9c0ae] bg-[#f7ede4] px-2.5 py-0.5 font-semibold text-[#8d3f21]"
              >
                #{tag}
                <ClearRoundedIcon sx={{ fontSize: 13 }} />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {error || preview.error ? (
        <div
          role="status"
          className="rounded-2xl border border-[#e3c2b4] bg-[#fdf3ee] px-5 py-3.5 text-sm font-medium text-[#8a351b]"
        >
          {error || preview.error}
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((placeholder) => (
            <div
              key={placeholder}
              className="aspect-[4/5] animate-pulse rounded-xl border border-[#e6d8ca] bg-[#fffdf9]"
            />
          ))}
        </div>
      ) : null}

      {!loading && !works.length ? (
        <div className="rounded-3xl border border-[#e6d8ca] bg-[#fffdf9] px-6 py-16 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#f4e9df] text-[#933a20]">
            <MusicNoteRoundedIcon />
          </span>
          <h2 className={`${styles.editorialHeading} mt-4 text-2xl font-bold text-[#241612]`}>
            Sin coincidencias en el catálogo
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#68574f]">
            Prueba otra palabra clave, cambia el instrumento o limpia los filtros activos.
          </p>
          {hasActiveFilters ? (
            <button type="button" onClick={clearFilters} className={`${styles.primaryCopperBtn} mt-6`}>
              Ver todo el catálogo
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Obra destacada arriba (solo sin filtros en vista Cuadrícula) */}
      {!loading && featuredWork ? (() => {
        const stats = getWorkStats(featuredWork);
        const isPlayingPreview = preview.slug === featuredWork.slug && preview.status === "playing";
        const isLoadingPreview = preview.slug === featuredWork.slug && preview.status === "loading";
        return (
          <article className={styles.featuredCard} aria-label={`Obra destacada: ${featuredWork.title}`}>
            <div className={styles.featuredMediaLayer} aria-hidden="true">
              <Image
                src="/instruments/aurora-featured-cover.webp"
                alt=""
                fill
                priority
                sizes="(max-width: 900px) 100vw, 1220px"
                className={styles.featuredMediaImg}
              />
            </div>
            <div className={styles.featuredVeil} aria-hidden="true" />
            <div className={styles.featuredBody}>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#933a20]">
                Obra destacada · {formatInstrument(featuredWork.instrument)}
                {stats.partCount > 1 ? ` · ${stats.partCount} pistas` : ""}
              </p>
              <h2 className={`${styles.editorialHeading} mt-2 text-3xl font-bold leading-tight text-[#241612] sm:text-4xl`}>
                {formatWorkTitle(featuredWork.title)}
              </h2>
              <p className="mt-2.5 max-w-md text-sm leading-6 text-[#544239]">
                {featuredWork.summary}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Link href={`/workspace/${featuredWork.slug}`} className={styles.primaryCopperBtn}>
                  <PlayArrowRoundedIcon fontSize="small" />
                  Abrir estudio
                </Link>
                <Link href={`/obra/${featuredWork.slug}`} className={styles.outlineBtn}>
                  Ver ficha
                </Link>
                <button
                  type="button"
                  disabled={isLoadingPreview}
                  onClick={() => void catalogPreviewAudio.toggle(featuredWork.slug)}
                  className={styles.outlineBtn}
                >
                  {isPlayingPreview ? (
                    <PauseRoundedIcon fontSize="small" />
                  ) : (
                    <PlayArrowRoundedIcon fontSize="small" />
                  )}
                  {isLoadingPreview ? "Cargando…" : isPlayingPreview ? "Detener" : "Escuchar 15s"}
                </button>
              </div>
            </div>
          </article>
        );
      })() : null}

      {/* Estantería Urtext 4:5 (4 columnas en escritorio = escala coleccionable equilibrada) */}
      {!loading && gridWorks.length > 0 && viewMode === "grid" ? (
        <div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
          {gridWorks.map((work) => {
            const theme = getUrtextCoverTheme(work);
            const { measureCount, partCount } = getWorkStats(work);
            const access = formatAccessTier(work.accessTier);
            const price = formatPriceUsd(work.priceCents);
            const isFav = favorites.includes(work.id);
            const isPlayingPreview = preview.slug === work.slug && preview.status === "playing";
            const isLoadingPreview = preview.slug === work.slug && preview.status === "loading";
            const titleLabel = formatWorkTitle(work.title);
            const composerLabel = formatComposer(work.composer);
            const instLabel = formatInstrument(work.instrument);
            const metaLine = [
              measureCount > 0 ? `${measureCount} comp.` : null,
              work.tempo ? `${work.tempo} BPM` : null,
              work.musicalKey ? formatMusicalKey(work.musicalKey) : null,
            ]
              .filter(Boolean)
              .join(" · ");

            return (
              <article key={work.id} className={styles.urtextCard}>
                <div className="relative">
                  <Link
                    href={`/obra/${work.slug}`}
                    className={styles.urtextCoverWrap}
                    style={{
                      background: theme.bg,
                      borderColor: theme.border,
                      color: theme.text,
                    }}
                  >
                    <div
                      className={styles.urtextInnerFrame}
                      style={{ "--urtext-inner-border": theme.innerBorder } as React.CSSProperties}
                    >
                      <div className="w-full pt-1">
                        <p className={styles.urtextKicker}>
                          {partCount > 1 ? `${partCount} pistas · cámara` : "Edición Urtext"}
                        </p>
                        <h3 className={`${styles.urtextTitle} mt-1.5`}>
                          {titleLabel}
                        </h3>
                        <div className={styles.urtextRule} aria-hidden="true" />
                        <p className={styles.urtextComposer} style={{ color: theme.muted }}>
                          {composerLabel}
                        </p>
                      </div>

                      <div className={styles.urtextEmblemWrap}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={theme.emblemSrc}
                          alt=""
                          aria-hidden="true"
                          className={styles[theme.emblemClass]}
                        />
                      </div>

                      <div className="flex flex-col items-center gap-1.5">
                        <span className="text-[11px] font-medium" style={{ color: theme.muted }}>
                          {instLabel} · {formatLevel(work.level)}
                        </span>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.12em]"
                          style={{ background: theme.badgeBg, color: theme.badgeText }}
                        >
                          {price && work.accessTier !== "free" ? `${access.label} · ${price}` : access.label}
                        </span>
                      </div>
                    </div>
                  </Link>

                  <button
                    type="button"
                    disabled={favoriteBusy === work.id}
                    aria-pressed={isFav}
                    aria-label={
                      isFav ? `Quitar ${titleLabel} de favoritos` : `Guardar ${titleLabel} en favoritos`
                    }
                    onClick={() => void toggleFavorite(work.id)}
                    className={`${styles.coverFavBtn} ${isFav ? styles.coverFavBtnActive : ""}`}
                  >
                    {isFav ? (
                      <BookmarkRoundedIcon sx={{ fontSize: 15 }} />
                    ) : (
                      <BookmarkBorderRoundedIcon sx={{ fontSize: 15 }} />
                    )}
                  </button>
                </div>

                <div className="flex items-start justify-between gap-2.5 px-0.5">
                  <div className="min-w-0">
                    <Link
                      href={`/obra/${work.slug}`}
                      className="block truncate text-[13px] font-bold text-[#241612] transition hover:text-[#933a20]"
                    >
                      {composerLabel} · {instLabel === "Ensamble de cámara" ? "Cámara" : instLabel}
                    </Link>
                    {metaLine ? (
                      <p className="mt-0.5 truncate text-[11.5px] text-[#705d53] tabular-nums">{metaLine}</p>
                    ) : null}
                    <Link
                      href={`/workspace/${work.slug}`}
                      className="mt-1.5 inline-flex items-center gap-1 text-[11.5px] font-bold text-[#933a20] transition hover:gap-2"
                    >
                      Abrir estudio
                      <ArrowForwardRoundedIcon sx={{ fontSize: 13 }} />
                    </Link>
                  </div>

                  <button
                    type="button"
                    disabled={isLoadingPreview}
                    aria-label={
                      isPlayingPreview
                        ? `Detener vista previa de ${titleLabel}`
                        : `Escuchar vista previa de ${titleLabel}`
                    }
                    title={isPlayingPreview ? "Detener muestra" : "Escuchar 15 segundos"}
                    onClick={() => void catalogPreviewAudio.toggle(work.slug)}
                    className={`${styles.circlePlayBtn} ${isPlayingPreview ? styles.circlePlayBtnActive : ""}`}
                  >
                    {isPlayingPreview ? (
                      <PauseRoundedIcon sx={{ fontSize: 16 }} />
                    ) : (
                      <PlayArrowRoundedIcon sx={{ fontSize: 17 }} />
                    )}
                  </button>
                </div>
              </article>
            );
          })}

          {!hasActiveFilters && page === 1 && totalWorks === 7 && gridWorks.length === 7 ? (
            <article className={styles.urtextCard}>
              <Link href="/studio" className={styles.creatorFolio}>
                <span className="grid h-12 w-12 place-items-center rounded-full border border-[#d6b79f] bg-[#fffdf9] text-[#933a20]">
                  <AddRoundedIcon />
                </span>
                <p className={styles.urtextKicker}>Convocatoria abierta</p>
                <h3 className={`${styles.urtextTitle} text-[#241612]`}>
                  Publica tu partitura
                </h3>
                <p className="max-w-[180px] text-xs leading-5 text-[#6b574b]">
                  Sube tu arreglo en MusicXML y compártelo con la comunidad.
                </p>
                <span className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#933a20]">
                  Abrir Creator Studio
                  <ArrowForwardRoundedIcon sx={{ fontSize: 13 }} />
                </span>
              </Link>
            </article>
          ) : null}
        </div>
      ) : null}

      {/* Vista Lista / Índice escaneable */}
      {!loading && gridWorks.length > 0 && viewMode === "list" ? (
        <div className={styles.listTable} role="table" aria-label="Índice del repertorio">
          {gridWorks.map((work) => {
            const { measureCount } = getWorkStats(work);
            const access = formatAccessTier(work.accessTier);
            const price = formatPriceUsd(work.priceCents);
            const isPlayingPreview = preview.slug === work.slug && preview.status === "playing";
            const isLoadingPreview = preview.slug === work.slug && preview.status === "loading";
            return (
              <div key={work.id} className={styles.listRow} role="row">
                <button
                  type="button"
                  disabled={isLoadingPreview}
                  aria-label={
                    isPlayingPreview
                      ? `Detener vista previa de ${work.title}`
                      : `Escuchar vista previa de ${work.title}`
                  }
                  onClick={() => void catalogPreviewAudio.toggle(work.slug)}
                  className={`${styles.circlePlayBtn} ${isPlayingPreview ? styles.circlePlayBtnActive : ""}`}
                >
                  {isPlayingPreview ? (
                    <PauseRoundedIcon sx={{ fontSize: 17 }} />
                  ) : (
                    <PlayArrowRoundedIcon sx={{ fontSize: 18 }} />
                  )}
                </button>

                <div className="min-w-0">
                  <Link
                    href={`/obra/${work.slug}`}
                    className={`${styles.editorialHeading} block truncate text-lg font-bold text-[#241612] hover:text-[#933a20]`}
                  >
                    {work.title}
                  </Link>
                  <p className="truncate text-xs text-[#705d53]">
                    {formatComposer(work.composer)}
                    <span className="md:hidden"> · {formatInstrument(work.instrument)}</span>
                  </p>
                </div>

                <span className="hidden truncate text-xs font-medium text-[#544239] md:block">
                  {formatInstrument(work.instrument)}
                </span>

                <span className="hidden truncate text-xs text-[#6f5d53] tabular-nums md:block">
                  {[
                    work.musicalKey ? formatMusicalKey(work.musicalKey) : null,
                    work.tempo ? `${work.tempo} BPM` : null,
                    measureCount > 0 ? `${measureCount} comp.` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>

                <span className="hidden rounded-full border border-[#e3d5c8] bg-[#faf4ec] px-2.5 py-0.5 text-[11px] font-semibold text-[#604c41] md:inline-flex">
                  {formatLevel(work.level)}
                  {price && work.accessTier !== "free" ? ` · ${price}` : access.tone === "premium" ? " · Plus" : ""}
                </span>

                <Link
                  href={`/workspace/${work.slug}`}
                  className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-bold text-[#933a20] hover:underline"
                >
                  Abrir estudio
                  <ArrowForwardRoundedIcon sx={{ fontSize: 14 }} />
                </Link>
              </div>
            );
          })}
        </div>
      ) : null}

      {!loading && pagination.totalPages > 1 ? (
        <nav aria-label="Paginación del catálogo" className={styles.paginationBar}>
          <button
            type="button"
            disabled={!pagination.hasPrev}
            onClick={() => goToPage(pagination.page - 1)}
            className={styles.pageBtn}
          >
            ← Anterior
          </button>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {pageItems.map((item, idx) =>
              item === "ellipsis" ? (
                <span key={`ellipsis-${idx}`} className={styles.pageEllipsis} aria-hidden="true">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  aria-current={item === pagination.page ? "page" : undefined}
                  aria-label={`Página ${item}`}
                  onClick={() => goToPage(item)}
                  className={`${styles.pageBtn} ${item === pagination.page ? styles.pageBtnActive : ""}`}
                >
                  {item}
                </button>
              ),
            )}
          </div>

          <button
            type="button"
            disabled={!pagination.hasNext}
            onClick={() => goToPage(pagination.page + 1)}
            className={styles.pageBtn}
          >
            Siguiente →
          </button>
        </nav>
      ) : null}
    </div>
  );
}
