"use client";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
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
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  filterPublicTags,
  formatAccessTier,
  formatAssetKind,
  formatComposer,
  formatInstrument,
  formatLevel,
  formatMusicalKey,
  formatPriceUsd,
} from "../catalogHelpers";
import styles from "./catalog.module.css";
import WorkScorePreview from "./WorkScorePreview";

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

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function WorkEditorialPage({ slug }: { slug: string }) {
  const router = useRouter();
  const [data, setData] = useState<WorkDetailPayload | null>(null);
  const [comments, setComments] = useState<WorkComment[]>([]);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [favBusy, setFavBusy] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [downloadBusy, setDownloadBusy] = useState("");
  const [selectedEditionId, setSelectedEditionId] = useState<string | undefined>(undefined);
  const [actionNotice, setActionNotice] = useState("");
  const [commentBody, setCommentBody] = useState("");
  const [commentBusy, setCommentBusy] = useState(false);
  const [commentNotice, setCommentNotice] = useState("");

  const loadComments = useCallback(async () => {
    const res = await fetch(`/api/catalog/works/${encodeURIComponent(slug)}/comments`, {
      cache: "no-store",
    });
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
        if (!workRes.ok) {
          throw new Error(workJson.message || workJson.error || "Obra no disponible.");
        }
        if (!active) return;
        setData(workJson);
        const defaultEd =
          workJson.work?.editions?.find((e: WorkEdition) => e.isDefault) ??
          workJson.work?.editions?.[0];
        setSelectedEditionId(defaultEd?.id);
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
        if (active) {
          setError(
            caught instanceof Error ? caught.message : "No se pudo cargar la ficha editorial.",
          );
        }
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
      setActionNotice("Inicia sesión para guardar esta obra en tus favoritos.");
      return;
    }
    setFavBusy(true);
    setActionNotice("");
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
      setActionNotice(caught instanceof Error ? caught.message : "Error al guardar favorito.");
    } finally {
      setFavBusy(false);
    }
  }

  async function toggleFollowCreator() {
    if (!data) return;
    if (!data.viewer.authenticated) {
      setActionNotice("Inicia sesión para seguir gratis a este creador.");
      return;
    }
    setFollowBusy(true);
    setActionNotice("");
    try {
      const nextFollow = !data.viewer.isFollowingCreator;
      const res = await fetch(
        `/api/economy/creators/${encodeURIComponent(data.work.owner.username)}/follow`,
        { method: nextFollow ? "POST" : "DELETE" },
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.message || payload.error || "No se pudo actualizar seguimiento.");
      }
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
      setActionNotice(
        caught instanceof Error ? caught.message : "No se pudo seguir al creador.",
      );
    } finally {
      setFollowBusy(false);
    }
  }

  function purchaseSingleWork() {
    router.push("/pago?tipo=work&item=" + encodeURIComponent(slug));
  }

  async function downloadAsset(assetId: string) {
    setDownloadBusy(assetId);
    setActionNotice("");
    try {
      const res = await fetch(
        `/api/studio/assets/${encodeURIComponent(assetId)}/access-url?disposition=attachment`,
      );
      const payload = await res.json();
      if (!res.ok || !payload.url) {
        throw new Error(
          payload.message || payload.error || "No tienes permiso para descargar este archivo.",
        );
      }
      window.location.assign(payload.url);
    } catch (caught) {
      setActionNotice(
        caught instanceof Error ? caught.message : "No se pudo iniciar la descarga.",
      );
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
      if (!res.ok) {
        throw new Error(payload.message || payload.error || "No se pudo publicar el comentario.");
      }
      setCommentBody("");
      await loadComments();
      setData((current) =>
        current
          ? {
              ...current,
              work: {
                ...current.work,
                stats: { ...current.work.stats, comments: current.work.stats.comments + 1 },
              },
            }
          : current,
      );
    } catch (caught) {
      setCommentNotice(
        caught instanceof Error ? caught.message : "No se pudo publicar el comentario.",
      );
    } finally {
      setCommentBusy(false);
    }
  }

  async function deleteComment(commentId: string) {
    try {
      const res = await fetch(`/api/catalog/comments/${encodeURIComponent(commentId)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("No se pudo eliminar el comentario.");
      setComments((current) => current.filter((item) => item.id !== commentId));
      setData((current) =>
        current
          ? {
              ...current,
              work: {
                ...current.work,
                stats: {
                  ...current.work.stats,
                  comments: Math.max(0, current.work.stats.comments - 1),
                },
              },
            }
          : current,
      );
    } catch (caught) {
      setCommentNotice(
        caught instanceof Error ? caught.message : "No se pudo eliminar el comentario.",
      );
    }
  }

  if (loading) {
    return (
      <div className={styles.dossierGrid}>
        <div className="h-[520px] animate-pulse rounded-2xl border border-[#e6d8ca] bg-[#fffdf9]" />
        <div className="h-[460px] animate-pulse rounded-2xl border border-[#e6d8ca] bg-[#fffdf9]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-3xl border border-[#e5d2c5] bg-[#fffdf9] p-12 text-center shadow-sm">
        <h1 className={`${styles.editorialHeading} text-3xl font-bold text-[#241612]`}>
          Obra no disponible
        </h1>
        <p className="mt-3 text-sm text-[#68574f]">
          {error || "La obra solicitada no existe o aún no ha sido publicada."}
        </p>
        <Link href="/biblioteca" className={`${styles.primaryCopperBtn} mt-6`}>
          Volver a la biblioteca
        </Link>
      </div>
    );
  }

  const { work, viewer } = data;
  const composerLabel = formatComposer(work.composer);
  const instLabel = formatInstrument(work.instrument);
  const access = formatAccessTier(work.accessTier);
  const priceLabel = formatPriceUsd(work.priceCents);
  const publicTags = filterPublicTags(work.tags);
  const activeEdition =
    work.editions.find((e) => e.id === selectedEditionId) ??
    work.editions.find((e) => e.isDefault) ??
    work.editions[0];
  const measureCount = activeEdition?.measureCount ?? 0;
  const editionBadgeLabel = activeEdition
    ? `Edición ${formatAccessTier(activeEdition.accessTier).label} · ${formatInstrument(activeEdition.instrument)}`
    : instLabel;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/biblioteca"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#5f4d44] transition hover:text-[#933a20]"
        >
          <ArrowBackRoundedIcon sx={{ fontSize: 18 }} />
          Volver a Biblioteca
        </Link>
        {work.status !== "published" ? (
          <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-bold uppercase text-amber-800">
            Vista editorial ({work.status})
          </span>
        ) : null}
      </div>

      {/* Dossier Urtext 65 / 35 */}
      <div className={styles.dossierGrid}>
        {/* Columna izquierda (65%): Partitura protagonista + Ediciones + Contexto */}
        <div className="space-y-7 min-w-0">
          <WorkScorePreview
            slug={work.slug}
            editionId={activeEdition?.id}
            title={work.title}
            composer={composerLabel}
            editionLabel={editionBadgeLabel}
          />

          {/* Ediciones disponibles */}
          <section className="space-y-4">
            <h2 className={`${styles.editorialHeading} text-2xl font-bold text-[#241612]`}>
              Ediciones disponibles ({work.editions.length})
            </h2>
            <p className="text-sm leading-6 text-[#6f5d53]">
              Cada edición puede tener un arreglo y unas partes diferentes. Abre una edición para escuchar sus pistas o silenciar la que quieras tocar.
            </p>

            {work.editions.map((edition) => {
              const edAccess = formatAccessTier(edition.accessTier);
              const isSelected = activeEdition?.id === edition.id;
              return (
                <article
                  key={edition.id}
                  className={`rounded-2xl border bg-[#fffdf9] p-5 sm:p-6 transition ${
                    isSelected ? "border-[#cfa388]" : "border-[#e5d6c9]"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className={`${styles.editorialHeading} text-xl font-bold text-[#241612]`}>
                          {edition.title}
                        </h3>
                        <span className="rounded-full bg-[#f4e9df] px-2.5 py-0.5 text-[11px] font-bold text-[#8d3f21]">
                          {edAccess.label}
                        </span>
                        {edition.isDefault ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6a564b]">
                            <VerifiedOutlinedIcon sx={{ fontSize: 13 }} className="text-[#933a20]" />
                            Principal
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-[#6f5d53]">
                        {formatInstrument(edition.instrument)} · {edition.measureCount} compases ·{" "}
                        {edition.parts.length}{" "}
                        {edition.parts.length === 1 ? "pista" : "pistas"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {work.editions.length > 1 && !isSelected ? (
                        <button
                          type="button"
                          onClick={() => setSelectedEditionId(edition.id)}
                          className="rounded-full border border-[#dfd0c2] px-3.5 py-2 text-xs font-semibold text-[#5a473e] transition hover:border-[#933a20] hover:text-[#933a20]"
                        >
                          Previsualizar
                        </button>
                      ) : null}
                      <Link
                        href={`/workspace/${work.slug}?edition=${encodeURIComponent(edition.id)}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#d6c2b2] bg-[#fffaf4] px-4 py-2 text-xs font-bold text-[#241612] transition hover:border-[#933a20] hover:text-[#933a20]"
                      >
                        Abrir esta edición
                        <ArrowForwardRoundedIcon sx={{ fontSize: 14 }} />
                      </Link>
                    </div>
                  </div>

                  {edition.parts.length > 0 ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {edition.parts.map((part) => (
                        <span
                          key={part.id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#ece0d5] bg-[#faf5ee] px-3 py-1 text-xs font-medium text-[#4c3930]"
                        >
                          <GraphicEqRoundedIcon sx={{ fontSize: 14 }} className="text-[#933a20]" />
                          {part.name}
                          {part.supportsTablature ? (
                            <em className="not-italic font-semibold text-[#8d3f21]">· Tab</em>
                          ) : null}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  {edition.downloads.length > 0 ? (
                    <div className="mt-5 border-t border-[#f0e6dc] pt-4">
                      <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#7c685c]">
                        Archivos de la edición
                      </span>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {edition.downloads.map((asset) => (
                          <div
                            key={asset.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-[#e8dbd0] bg-[#fcf9f4] px-3.5 py-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <strong className="block truncate text-[#241612]">
                                {formatAssetKind(asset.kind)} · {formatBytes(asset.sizeBytes)}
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
                                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#241612] px-3 py-1.5 font-bold text-[#fffaf4] transition hover:bg-[#933a20] disabled:opacity-50"
                              >
                                <DownloadRoundedIcon sx={{ fontSize: 14 }} />
                                Descargar
                              </button>
                            ) : (
                              <Link
                                href="/pricing"
                                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#d6c2b2] px-2.5 py-1.5 font-bold text-[#933a20]"
                              >
                                <LockOutlinedIcon sx={{ fontSize: 13 }} />
                                Planes
                              </Link>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </section>

          {work.youtubeUrl ? (
            <section className="overflow-hidden rounded-2xl border border-[#e5d6c9] bg-[#fffdf9] p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#933a20]">
                Video guía del creador
              </p>
              <div className="mt-3 overflow-hidden rounded-xl bg-[#201816]">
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

          {work.composerBio || work.license ? (
            <section className="rounded-2xl border border-[#e5d6c9] bg-[#fffdf9] p-6 space-y-4">
              {work.composerBio ? (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#933a20]">
                    Sobre {composerLabel}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[#58463d]">{work.composerBio}</p>
                </div>
              ) : null}
              {work.license ? (
                <div className={work.composerBio ? "border-t border-[#efe5dc] pt-4" : ""}>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#933a20]">
                    Derechos y uso
                  </p>
                  <h3 className={`${styles.editorialHeading} mt-1 text-lg font-bold text-[#241612]`}>
                    {work.license.name}
                  </h3>
                  <p className="mt-1 text-xs leading-6 text-[#68574f]">{work.license.summary}</p>
                </div>
              ) : null}
            </section>
          ) : null}
        </div>

        {/* Columna derecha fija (35%): Dossier + Acciones + Notas de estudio */}
        <aside className={styles.dossierStickyCol}>
          <section className={styles.dossierPanel}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#f4e6da] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8d3f21]">
                {access.label}
              </span>
              {priceLabel && work.accessTier !== "free" ? (
                <span className="text-xs font-bold text-[#241612]">{priceLabel} USD</span>
              ) : null}
            </div>

            <h1 className={`${styles.editorialHeading} mt-4 text-3xl font-bold leading-tight text-[#241612] sm:text-4xl`}>
              {work.title}
            </h1>
            <p className="mt-1.5 text-sm font-semibold text-[#933a20]">
              {composerLabel}
              {work.arranger ? (
                <span className="font-normal text-[#756156]"> · Arr. {work.arranger}</span>
              ) : null}
            </p>
            <p className="mt-4 text-sm leading-6 text-[#58463d]">{work.summary}</p>

            {/* Botones principales (un solo CTA sólido cobre) */}
            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                href={
                  activeEdition
                    ? `/workspace/${work.slug}?edition=${encodeURIComponent(activeEdition.id)}`
                    : `/workspace/${work.slug}`
                }
                className={`${styles.primaryCopperBtn} w-full`}
              >
                <PlayArrowRoundedIcon fontSize="small" />
                Abrir en el estudio
              </Link>

              <button
                type="button"
                disabled={favBusy}
                onClick={() => void toggleFavorite()}
                className={`${styles.outlineBtn} w-full`}
              >
                {viewer.isFavorite ? (
                  <BookmarkRoundedIcon fontSize="small" className="text-[#933a20]" />
                ) : (
                  <BookmarkBorderRoundedIcon fontSize="small" />
                )}
                {viewer.isFavorite ? "Guardada en favoritos" : "Guardar en favoritos"}
                {work.stats.favorites > 0 ? ` (${work.stats.favorites})` : ""}
              </button>

              {priceLabel && !viewer.canManage && !viewer.hasPurchased ? (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={purchaseSingleWork}
                    className="inline-flex min-h-[2.6rem] w-full items-center justify-center gap-2 rounded-full border border-[#cfa88f] bg-[#fdf3eb] px-4 text-xs font-bold text-[#8d3f21] transition hover:border-[#933a20] hover:bg-[#f7e7da]"
                  >
                    <ShoppingBagOutlinedIcon sx={{ fontSize: 16 }} />
                    Adquirir edición · {priceLabel} USD
                  </button>
                  <p className="mt-1 text-center text-[11px] text-[#7c6a60]">
                    Simulador de pago de prueba
                  </p>
                </div>
              ) : viewer.hasPurchased ? (
                <span className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#b8d4be] bg-[#edf7ef] px-4 py-2 text-xs font-bold text-[#2f5d50]">
                  <VerifiedOutlinedIcon sx={{ fontSize: 15 }} /> Adquirida en tu colección
                </span>
              ) : null}
            </div>

            {actionNotice ? (
              <p
                role="status"
                className="mt-4 rounded-xl border border-[#e3c2b4] bg-[#fdf3ee] px-3.5 py-2.5 text-xs font-semibold text-[#8a351b]"
              >
                {actionNotice}
              </p>
            ) : null}

            {/* Rejilla técnica 2x3 con divisores 1px */}
            <dl className={`${styles.metaGrid} mt-6 text-xs`}>
              <div className={styles.metaCell}>
                <dt className="text-[#7e6a5e]">Instrumento</dt>
                <dd className="mt-0.5 font-semibold text-[#241612]">{instLabel}</dd>
              </div>
              <div className={styles.metaCell}>
                <dt className="text-[#7e6a5e]">Nivel</dt>
                <dd className="mt-0.5 font-semibold text-[#241612]">{formatLevel(work.level)}</dd>
              </div>
              <div className={styles.metaCell}>
                <dt className="text-[#7e6a5e]">Tempo</dt>
                <dd className="mt-0.5 font-semibold text-[#241612] tabular-nums">
                  {work.tempo ? `${work.tempo} BPM` : "Libre"}
                </dd>
              </div>
              <div className={styles.metaCell}>
                <dt className="text-[#7e6a5e]">Tonalidad</dt>
                <dd className="mt-0.5 font-semibold text-[#241612]">
                  {[formatMusicalKey(work.musicalKey), work.timeSignature]
                    .filter(Boolean)
                    .join(" · ")}
                </dd>
              </div>
              <div className={styles.metaCell}>
                <dt className="text-[#7e6a5e]">Compases</dt>
                <dd className="mt-0.5 font-semibold text-[#241612] tabular-nums">
                  {measureCount > 0 ? measureCount : "Según edición"}
                </dd>
              </div>
              <div className={styles.metaCell}>
                <dt className="text-[#7e6a5e]">Licencia</dt>
                <dd className="mt-0.5 truncate font-semibold text-[#241612]">
                  {work.license?.name ?? "Estándar"}
                </dd>
              </div>
            </dl>

            {/* Creador + tags públicos */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6e5a4f]">
              <Link
                href={`/perfil/${work.owner.username}`}
                className="font-semibold text-[#241612] hover:text-[#933a20] hover:underline"
              >
                {work.owner.displayName}
              </Link>
              {!viewer.isOwner ? (
                <button
                  type="button"
                  disabled={followBusy}
                  onClick={() => void toggleFollowCreator()}
                  className="inline-flex items-center gap-1 rounded-full border border-[#dfd0c2] px-3 py-1 font-semibold text-[#5a473e] transition hover:border-[#933a20] hover:text-[#933a20] disabled:opacity-50"
                >
                  <PersonAddAlt1RoundedIcon sx={{ fontSize: 13 }} />
                  {viewer.isFollowingCreator ? "Siguiendo" : "Seguir"}
                  {typeof work.owner.followersCount === "number" && work.owner.followersCount > 0
                    ? ` · ${work.owner.followersCount}`
                    : ""}
                </button>
              ) : null}
            </div>

            {publicTags.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {publicTags.map((tag) => (
                  <Link
                    key={tag.id}
                    href={`/biblioteca?tag=${encodeURIComponent(tag.slug)}`}
                    className="text-[11px] font-medium text-[#7e6a5e] hover:text-[#933a20]"
                  >
                    #{tag.name}
                  </Link>
                ))}
              </div>
            ) : null}
          </section>

          {/* Notas de estudio (comunidad) */}
          <section className={styles.dossierPanel}>
            <div className="flex items-center gap-2">
              <ChatBubbleOutlineRoundedIcon sx={{ fontSize: 18 }} className="text-[#933a20]" />
              <h2 className={`${styles.editorialHeading} text-xl font-bold text-[#241612]`}>
                Notas de estudio{comments.length > 0 ? ` (${comments.length})` : ""}
              </h2>
            </div>

            {commentNotice ? (
              <p
                role="status"
                className="mt-3 rounded-xl border border-[#e3c2b4] bg-[#fdf3ee] px-3.5 py-2 text-xs font-semibold text-[#8a351b]"
              >
                {commentNotice}
              </p>
            ) : null}

            {viewer.authenticated ? (
              <form onSubmit={submitComment} className="mt-3.5 space-y-2.5">
                <textarea
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  maxLength={1500}
                  required
                  placeholder="Comparte una nota de digitación, pedal o fraseo…"
                  className="min-h-20 w-full rounded-xl border border-[#dfd0c2] bg-[#fcf9f4] p-3 text-xs leading-5 outline-none transition focus:border-[#933a20] focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={commentBusy}
                  className={`${styles.outlineBtn} w-full`}
                >
                  {commentBusy ? "Publicando…" : "Publicar nota"}
                </button>
              </form>
            ) : (
              <p className="mt-3 text-xs leading-5 text-[#68574f]">
                Comparte consejos de digitación o fraseo para esta obra.{" "}
                <Link
                  href={`/login?next=/obra/${work.slug}`}
                  className="font-bold text-[#933a20] hover:underline"
                >
                  Iniciar sesión →
                </Link>
              </p>
            )}

            {comments.length > 0 ? (
              <div className="mt-4 space-y-3 border-t border-[#efe5dc] pt-4">
                {comments.map((comment) => {
                  const canDelete = isAdmin || sessionUserId === comment.author.id;
                  return (
                    <article key={comment.id} className="rounded-xl bg-[#faf5ee] p-3.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/perfil/${comment.author.username}`}
                          className="font-bold text-[#241612] hover:text-[#933a20]"
                        >
                          {comment.author.displayName}
                        </Link>
                        {canDelete ? (
                          <button
                            type="button"
                            onClick={() => void deleteComment(comment.id)}
                            aria-label="Eliminar nota"
                            className="text-[#933a20] hover:text-red-700"
                          >
                            <DeleteOutlineRoundedIcon sx={{ fontSize: 15 }} />
                          </button>
                        ) : null}
                      </div>
                      <p className="mt-1.5 whitespace-pre-line leading-5 text-[#4e3d35]">
                        {comment.body}
                      </p>
                    </article>
                  );
                })}
              </div>
            ) : null}
          </section>
        </aside>
      </div>
    </div>
  );
}
