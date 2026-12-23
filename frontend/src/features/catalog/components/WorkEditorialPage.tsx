"use client";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import BookmarkBorderRoundedIcon from "@mui/icons-material/BookmarkBorderRounded";
import BookmarkRoundedIcon from "@mui/icons-material/BookmarkRounded";
import ChatBubbleOutlineRoundedIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import GraphicEqRoundedIcon from "@mui/icons-material/GraphicEqRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PersonAddAlt1RoundedIcon from "@mui/icons-material/PersonAddAlt1Rounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

type WorkEdition = {
  id: string;
  slug: string;
  title: string;
  instrument: string;
  accessTier: string;
  status: string;
  isDefault: boolean;
  origin: string;
  measureCount: number;
  parts: Array<{
    id: string;
    name: string;
    instrument: string;
    staffCount: number;
    supportsTablature: boolean;
  }>;
  downloads: Array<{
    id: string;
    code: string;
    kind: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    access: string;
    allowed: boolean;
    lockedReason: string | null;
  }>;
};

type WorkDetailPayload = {
  work: {
    id: string;
    slug: string;
    title: string;
    summary: string;
    composer: string;
    composerBio: string | null;
    arranger: string | null;
    instrument: string;
    level: string;
    tempo: number | null;
    musicalKey: string | null;
    timeSignature: string | null;
    accessTier: string;
    priceCents?: number | null;
    youtubeUrl?: string | null;
    status: string;
    publishedAt: string | null;
    owner: { id?: string; username: string; displayName: string; followersCount?: number };
    license: { name: string; summary: string; attributionRequired: boolean } | null;
    tags: Array<{ id: string; slug: string; name: string }>;
    editions: WorkEdition[];
    stats: { favorites: number; comments: number };
  };
  viewer: {
    authenticated: boolean;
    displayName: string;
    subscriptionTier: string;
    isFavorite: boolean;
    hasPurchased?: boolean;
    isFollowingCreator?: boolean;
    isOwner?: boolean;
    canComment: boolean;
    canManage: boolean;
  };
};

type WorkComment = {
  id: string;
  body: string;
  createdAt: string;
  author: {
    id: string;
    username: string;
    displayName: string;
    headline: string | null;
    roles: string[];
  };
};

const levelLabels: Record<string, string> = {
  beginner: "Inicial",
  intermediate: "Intermedio",
  advanced: "Avanzado",
  virtuoso: "Virtuoso",
  professional: "Profesional",
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function WorkEditorialPage({ slug }: { slug: string }) {
  const [data, setData] = useState<WorkDetailPayload | null>(null);
  const [comments, setComments] = useState<WorkComment[]>([]);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [favBusy, setFavBusy] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);

  const [downloadBusy, setDownloadBusy] = useState("");
  const [commentBody, setCommentBody] = useState("");
  const [commentBusy, setCommentBusy] = useState(false);
  const [commentNotice, setCommentNotice] = useState("");

  const loadComments = useCallback(async () => {
    const res = await fetch(`/api/catalog/works/${encodeURIComponent(slug)}/comments`, { cache: "no-store" });
    if (res.ok) {
      const payload = await res.json();
      setComments(payload.comments ?? []);
    }
  }, [slug]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/catalog/works/${encodeURIComponent(slug)}`, { cache: "no-store" }),
      fetch(`/api/catalog/works/${encodeURIComponent(slug)}/comments`, { cache: "no-store" }),
      fetch("/api/auth/me", { cache: "no-store" }),
    ])
      .then(async ([workRes, commentsRes, authRes]) => {
        const workJson = await workRes.json();
        if (!workRes.ok) throw new Error(workJson.message || workJson.error || "Obra no disponible.");
        if (!active) return;
        setData(workJson);
        if (commentsRes.ok) {
          const cJson = await commentsRes.json();
          if (active) setComments(cJson.comments ?? []);
        }
        if (authRes.ok) {
          const aJson = await authRes.json();
          if (active && aJson.user) {
            setSessionUserId(aJson.user.id);
            setIsAdmin(Boolean(aJson.user.roles?.includes("admin")));
          }
        }
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : "No se pudo cargar la ficha editorial.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  async function toggleFavorite() {
    if (!data) return;
    if (!data.viewer.authenticated) {
      setCommentNotice("Inicia sesión para guardar esta obra en tus favoritos.");
      return;
    }
    setFavBusy(true);
    try {
      const nextFav = !data.viewer.isFavorite;
      const res = await fetch("/api/favorites", {
        method: nextFav ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workId: data.work.id }),
      });
      if (!res.ok) throw new Error("No se pudo actualizar favoritos.");
      setData((current) =>
        current
          ? {
              ...current,
              viewer: { ...current.viewer, isFavorite: nextFav },
              work: {
                ...current.work,
                stats: {
                  ...current.work.stats,
                  favorites: Math.max(0, current.work.stats.favorites + (nextFav ? 1 : -1)),
                },
              },
            }
          : current,
      );
    } catch (caught) {
      setCommentNotice(caught instanceof Error ? caught.message : "Error al guardar favorito.");
    } finally {
      setFavBusy(false);
    }
  }

  async function toggleFollowCreator() {
    if (!data) return;
    if (!data.viewer.authenticated) {
      setCommentNotice("Inicia sesión para seguir gratis a este creador.");
      return;
    }
    setFollowBusy(true);
    try {
      const nextFollow = !data.viewer.isFollowingCreator;
      const res = await fetch(`/api/economy/creators/${encodeURIComponent(data.work.owner.username)}/follow`, {
        method: nextFollow ? "POST" : "DELETE",
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.message || payload.error || "No se pudo actualizar seguimiento.");
      setData((current) =>
        current
          ? {
              ...current,
              viewer: { ...current.viewer, isFollowingCreator: nextFollow },
              work: {
                ...current.work,
                owner: { ...current.work.owner, followersCount: payload.followersCount },
              },
            }
          : current,
      );
    } catch (caught) {
      setCommentNotice(caught instanceof Error ? caught.message : "No se pudo seguir al creador.");
    } finally {
      setFollowBusy(false);
    }
  }

  function purchaseSingleWork() {
    window.location.assign("/pago?tipo=work&item="+encodeURIComponent(slug));
  }

  async function downloadAsset(assetId: string) {
    setDownloadBusy(assetId);
    try {
      const res = await fetch(`/api/studio/assets/${encodeURIComponent(assetId)}/access-url?disposition=attachment`);
      const payload = await res.json();
      if (!res.ok || !payload.url) {
        throw new Error(payload.message || payload.error || "No tienes permiso para descargar este archivo.");
      }
      window.location.assign(payload.url);
    } catch (caught) {
      setCommentNotice(caught instanceof Error ? caught.message : "No se pudo iniciar la descarga.");
    } finally {
      setDownloadBusy("");
    }
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!commentBody.trim()) return;
    setCommentBusy(true);
    setCommentNotice("");
    try {
      const res = await fetch(`/api/catalog/works/${encodeURIComponent(slug)}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: commentBody.trim() }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.message || payload.error || "No se pudo publicar el comentario.");
      setCommentBody("");
      await loadComments();
    } catch (caught) {
      setCommentNotice(caught instanceof Error ? caught.message : "No se pudo publicar el comentario.");
    } finally {
      setCommentBusy(false);
    }
  }

  async function deleteComment(commentId: string) {
    try {
      const res = await fetch(`/api/catalog/comments/${encodeURIComponent(commentId)}`, { method: "DELETE" });
      if (!res.ok) throw new Error("No se pudo eliminar el comentario.");
      setComments((current) => current.filter((item) => item.id !== commentId));
    } catch (caught) {
      setCommentNotice(caught instanceof Error ? caught.message : "No se pudo eliminar el comentario.");
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-72 animate-pulse rounded-3xl border border-[#ead8ca] bg-white/80" />
        <div className="h-64 animate-pulse rounded-3xl border border-[#ead8ca] bg-white/70" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-3xl border border-[#e7cfc0] bg-white p-10 text-center shadow-sm">
        <h1 className="font-serif text-3xl font-bold text-[#201816]">Obra no disponible</h1>
        <p className="mt-3 text-sm text-[#68574f]">{error || "La obra solicitada no existe o aún no ha sido publicada."}</p>
        <Link href="/biblioteca" className="mt-6 inline-flex rounded-xl bg-[#8d3f21] px-5 py-3 text-sm font-bold text-white">
          Volver a la biblioteca
        </Link>
      </div>
    );
  }

  const { work, viewer } = data;

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-3xl border border-[#ead8ca] bg-[linear-gradient(135deg,#211613_0%,#352018_60%,#69311b_100%)] p-8 text-[#fff9f4] shadow-xl sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/biblioteca"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-bold text-[#f4d7c5] transition hover:bg-white/20"
          >
            <ArrowBackRoundedIcon sx={{ fontSize: 16 }} />
            Volver al catálogo
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#f3cbb4]">
              {work.accessTier === "free" ? "Acceso libre" : work.accessTier === "premium" ? "Membresía Plus / Pro" : "Acceso mixto"}
            </span>
            {work.status !== "published" ? (
              <span className="rounded-full bg-amber-300/20 px-3 py-1 text-[11px] font-bold uppercase text-amber-200">
                Vista editorial ({work.status})
              </span>
            ) : null}
          </div>
        </div>

        <div className="mt-7 grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
          <div>
            <h1 className="font-serif text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">{work.title}</h1>
            <p className="mt-3 text-lg font-semibold text-[#f0bfa3]">
              {work.composer}
              {work.arranger ? <span className="font-normal text-[#e3cab9]"> · Arreglo de {work.arranger}</span> : null}
            </p>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-[#ead8ca] sm:text-base">{work.summary}</p>

            <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-[#e6cfc0]">
              <span>
                Publicada por{" "}
                <Link href={`/perfil/${work.owner.username}`} className="font-bold text-white underline underline-offset-4">
                  {work.owner.displayName} (@{work.owner.username})
                </Link>
              </span>
              {!viewer.isOwner ? (
                <button
                  type="button"
                  disabled={followBusy}
                  onClick={() => void toggleFollowCreator()}
                  className={
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-bold transition disabled:opacity-50 " +
                    (viewer.isFollowingCreator
                      ? "border-emerald-300/40 bg-emerald-400/20 text-emerald-100"
                      : "border-white/25 bg-white/15 text-white hover:bg-white/25")
                  }
                >
                  <PersonAddAlt1RoundedIcon sx={{ fontSize: 14 }} />
                  {viewer.isFollowingCreator ? "Siguiendo" : "Seguir gratis"}
                  {typeof work.owner.followersCount === "number" ? ` · ${work.owner.followersCount}` : ""}
                </button>
              ) : null}
              {work.tags.map((tag) => (
                <span key={tag.id} className="rounded-full bg-white/10 px-3 py-1 font-semibold">
                  #{tag.name}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md">
            <Link
              href={`/workspace/${work.slug}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e6b99f] px-5 py-3.5 text-center text-sm font-bold text-[#201816] shadow-lg transition hover:bg-[#f2ceb8]"
            >
              <PlayArrowRoundedIcon />
              Abrir en Estudio Interactivo
            </Link>
            {work.priceCents && !viewer.canManage && !viewer.hasPurchased ? (
              <button
                type="button"
                
                onClick={() => void purchaseSingleWork()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#8d3f21] px-4 py-3 text-sm font-bold text-white shadow transition hover:bg-[#733217] disabled:opacity-50"
              >
                <ShoppingBagOutlinedIcon fontSize="small" />
                {`Probar pago ($${(work.priceCents / 100).toFixed(2)} USD)`}
              </button>
            ) : viewer.hasPurchased ? (
              <span className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300/35 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-100">
                <VerifiedOutlinedIcon sx={{ fontSize: 15 }} /> Adquirida en tu colección permanente
              </span>
            ) : null}
            <button
              type="button"
              disabled={favBusy}
              onClick={() => void toggleFavorite()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/20 disabled:opacity-50"
            >
              {viewer.isFavorite ? <BookmarkRoundedIcon fontSize="small" /> : <BookmarkBorderRoundedIcon fontSize="small" />}
              {viewer.isFavorite ? "Guardada en tu atril" : "Guardar en favoritos"} ({work.stats.favorites})
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ["Instrumentación", work.instrument],
          ["Nivel sugerido", levelLabels[work.level] ?? work.level],
          ["Tempo base", work.tempo ? `${work.tempo} BPM` : "Libre / Rubato"],
          ["Tonalidad y compás", [work.musicalKey, work.timeSignature].filter(Boolean).join(" · ") || "Según partitura"],
          ["Licencia editorial", work.license?.name ?? "Estándar Contemporáneo"],
        ].map(([label, value]) => (
          <article key={label} className="rounded-2xl border border-[#ead8ca] bg-white/90 p-5 shadow-sm">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8d3f21]">{label}</span>
            <strong className="mt-1.5 block font-serif text-lg text-[#201816]">{value}</strong>
          </article>
        ))}
      </section>

      <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr]">
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8d3f21]">Partituras y arreglos</p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-[#201816]">
                Ediciones disponibles ({work.editions.length})
              </h2>
            </div>
          </div>

          {work.editions.map((edition) => (
            <article key={edition.id} className="rounded-3xl border border-[#e6d5c8] bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif text-2xl font-bold text-[#201816]">{edition.title}</h3>
                    {edition.isDefault ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#f7ece4] px-3 py-0.5 text-[11px] font-bold text-[#8d3f21]">
                        <VerifiedOutlinedIcon sx={{ fontSize: 13 }} /> Edición principal
                      </span>
                    ) : null}
                    <span className="rounded-full border border-[#dfd0c5] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#66534a]">
                      {edition.accessTier}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#68574f]">
                    {edition.instrument} · {edition.measureCount} compases · {edition.parts.length}{" "}
                    {edition.parts.length === 1 ? "pista instrumental" : "pistas instrumentales"}
                  </p>
                </div>

                <Link
                  href={`/workspace/${work.slug}?edition=${encodeURIComponent(edition.id)}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#201816] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#8d3f21]"
                >
                  <PlayArrowRoundedIcon fontSize="small" />
                  Estudiar esta edición
                </Link>
              </div>

              {edition.parts.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {edition.parts.map((part) => (
                    <span
                      key={part.id}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#ece0d7] bg-[#fffaf6] px-3 py-1.5 text-xs font-semibold text-[#4e3b33]"
                    >
                      <GraphicEqRoundedIcon sx={{ fontSize: 14 }} className="text-[#8d3f21]" />
                      {part.name}
                      {part.supportsTablature ? <em className="not-italic text-[#8d3f21]">· Tab</em> : null}
                    </span>
                  ))}
                </div>
              ) : null}

              {edition.downloads.length > 0 ? (
                <div className="mt-5 border-t border-[#f0e4db] pt-4">
                  <span className="block text-[11px] font-bold uppercase tracking-[0.15em] text-[#7b675e]">
                    Archivos adjuntos de la edición
                  </span>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {edition.downloads.map((asset) => (
                      <div
                        key={asset.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#e6d7cc] bg-[#fffdfb] px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <strong className="block truncate uppercase text-[#201816]">
                            {asset.kind} · {formatBytes(asset.sizeBytes)}
                          </strong>
                          <span className="block truncate text-[#75645c]">
                            {asset.lockedReason ?? asset.originalName}
                          </span>
                        </div>
                        {asset.allowed ? (
                          <button
                            type="button"
                            disabled={downloadBusy === asset.id}
                            onClick={() => void downloadAsset(asset.id)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#8d3f21] px-3 py-1.5 font-bold text-white transition hover:bg-[#733217] disabled:opacity-50"
                          >
                            <DownloadRoundedIcon sx={{ fontSize: 15 }} />
                            Descargar
                          </button>
                        ) : (
                          <Link
                            href="/pricing"
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#d8c8bc] px-2.5 py-1.5 font-bold text-[#8d3f21]"
                          >
                            <LockOutlinedIcon sx={{ fontSize: 14 }} />
                            Planes
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </article>
          ))}
        </section>

        <aside className="space-y-6">
          {work.youtubeUrl ? (
            <section className="overflow-hidden rounded-3xl border border-[#ead8ca] bg-white/90 p-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8d3f21]">Video guía del creador</p>
              <div className="mt-3 overflow-hidden rounded-2xl bg-[#201816]">
                <iframe
                  src={work.youtubeUrl}
                  title={`Video de ${work.title}`}
                  className="aspect-video w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </section>
          ) : null}

          {work.license ? (
            <section className="rounded-3xl border border-[#ead8ca] bg-white/90 p-6 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8d3f21]">Derechos y uso</p>
              <h3 className="mt-2 font-serif text-xl font-bold text-[#201816]">{work.license.name}</h3>
              <p className="mt-2 text-xs leading-6 text-[#5f514c]">{work.license.summary}</p>
            </section>
          ) : null}

          <section className="rounded-3xl border border-[#ead8ca] bg-white/90 p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <ChatBubbleOutlineRoundedIcon fontSize="small" className="text-[#8d3f21]" />
              <h2 className="font-serif text-2xl font-bold text-[#201816]">
                Notas de la comunidad ({comments.length})
              </h2>
            </div>

            {commentNotice ? (
              <p className="mt-3 rounded-xl border border-[#e3c7b5] bg-[#fff7f2] px-3.5 py-2.5 text-xs font-semibold text-[#8d3f21]">
                {commentNotice}
              </p>
            ) : null}

            {viewer.authenticated ? (
              <form onSubmit={submitComment} className="mt-4 space-y-3">
                <textarea
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  maxLength={1500}
                  required
                  placeholder="Comparte una observación sobre interpretación, digitación o fraseo..."
                  className="min-h-24 w-full rounded-xl border border-[#dfd0c5] bg-[#fffdfb] p-3 text-xs leading-5 outline-none transition focus:border-[#8d3f21]"
                />
                <button
                  type="submit"
                  disabled={commentBusy}
                  className="w-full rounded-xl bg-[#8d3f21] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#733217] disabled:opacity-50"
                >
                  {commentBusy ? "Publicando..." : "Publicar comentario"}
                </button>
              </form>
            ) : (
              <div className="mt-4 rounded-2xl border border-[#ead8ca] bg-[#fff9f4] p-4 text-xs leading-5 text-[#5f514c]">
                <Link href={`/login?next=/obra/${work.slug}`} className="font-bold text-[#8d3f21] underline">
                  Inicia sesión
                </Link>{" "}
                para dejar comentarios de estudio o consultas al arreglista.
              </div>
            )}

            <div className="mt-5 space-y-3">
              {comments.length === 0 ? (
                <p className="text-xs text-[#7c6a61]">Sé el primero en compartir una nota de interpretación sobre esta obra.</p>
              ) : (
                comments.map((comment) => {
                  const canDelete = isAdmin || sessionUserId === comment.author.id;
                  return (
                    <article key={comment.id} className="rounded-2xl border border-[#efe2d8] bg-[#fffdfb] p-4 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link href={`/perfil/${comment.author.username}`} className="font-bold text-[#201816] hover:text-[#8d3f21]">
                            {comment.author.displayName}
                          </Link>
                          <span className="ml-1.5 text-[#8a766c]">@{comment.author.username}</span>
                        </div>
                        {canDelete ? (
                          <button
                            type="button"
                            onClick={() => void deleteComment(comment.id)}
                            aria-label="Eliminar comentario"
                            className="text-[#9a4525] hover:text-red-700"
                          >
                            <DeleteOutlineRoundedIcon sx={{ fontSize: 16 }} />
                          </button>
                        ) : null}
                      </div>
                      <p className="mt-2 whitespace-pre-line leading-5 text-[#4d3d37]">{comment.body}</p>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
