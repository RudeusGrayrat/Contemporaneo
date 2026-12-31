"use client";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import LanguageRoundedIcon from "@mui/icons-material/LanguageRounded";
import PersonAddAlt1RoundedIcon from "@mui/icons-material/PersonAddAlt1Rounded";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import { formatAccessTier } from "@/features/catalog/catalogHelpers";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, use, useEffect, useState } from "react";

type PublicProfileData = {
  username: string;
  displayName: string;
  roles: string[];
  creatorStatus: string;
  joinedAt: string;
  headline: string | null;
  bio: string | null;
  location: string | null;
  websiteUrl: string | null;
  socialLinks: Record<string, string>;
  works: Array<{
    id: string;
    slug: string;
    title: string;
    summary: string;
    composer: string;
    instrument: string;
    level: string;
    accessTier: string;
    priceCents?: number | null;
  }>;
  isFollowing?: boolean;
  isOwnProfile?: boolean;
  stats: {
    publishedWorks: number;
    followersCount?: number;
    favoritesCount: number;
    commentsCount: number;
  };
};

export default function PublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = use(params);
  const router = useRouter();
  const [profile, setProfile] = useState<PublicProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [followBusy, setFollowBusy] = useState(false);
  const [orderBusy, setOrderBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function toggleFollow() {
    if (!profile) return;
    setFollowBusy(true);
    setNotice("");
    try {
      const next = !profile.isFollowing;
      const res = await fetch(`/api/economy/creators/${encodeURIComponent(profile.username)}/follow`, {
        method: next ? "POST" : "DELETE",
      });
      const payload = await res.json();
      if (res.status === 401) {
        router.push(`/login?next=/perfil/${encodeURIComponent(profile.username)}`);
        return;
      }
      if (!res.ok) throw new Error(payload.message || payload.error || "No se pudo actualizar seguimiento.");
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              isFollowing: next,
              stats: { ...prev.stats, followersCount: payload.followersCount },
            }
          : prev,
      );
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "No se pudo seguir al creador.");
    } finally {
      setFollowBusy(false);
    }
  }

  async function submitCustomOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    setOrderBusy(true);
    setNotice("");
    const formEl = event.currentTarget;
    const fd = new FormData(formEl);
    const budgetUsd = Number(fd.get("budgetUsd") || 15);
    try {
      const res = await fetch(`/api/economy/creators/${encodeURIComponent(profile.username)}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          songTitle: fd.get("songTitle"),
          instrument: fd.get("instrument"),
          targetLevel: fd.get("targetLevel"),
          notes: fd.get("notes"),
          budgetCents: Math.round(budgetUsd * 100),
        }),
      });
      const payload = await res.json();
      if (res.status === 401) {
        router.push(`/login?next=/perfil/${encodeURIComponent(profile.username)}`);
        return;
      }
      if (!res.ok) throw new Error(payload.message || payload.error || "No se pudo enviar el encargo.");
      formEl.reset();
      setNotice("¡Encargo enviado al creador! Recibirás una notificación cuando acepte tu pedido.");
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "No se pudo enviar el encargo.");
    } finally {
      setOrderBusy(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch(`/api/profile/public/${encodeURIComponent(username)}`, { cache: "no-store" })
      .then(async (res) => {
        const payload = await res.json();
        if (!res.ok) throw new Error(payload.message || payload.error || "Perfil no encontrado.");
        if (active) setProfile(payload.profile);
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : "Perfil no disponible.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [username]);

  return (
    <main className="min-h-screen bg-[#fff9f4] px-6 pb-24 pt-28 text-[#201816] lg:px-10">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/comunidad"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#8d3f21] hover:underline"
        >
          <ArrowBackRoundedIcon sx={{ fontSize: 16 }} />
          Volver a la comunidad
        </Link>

        {loading ? (
          <div className="mt-6 h-72 animate-pulse rounded-3xl border border-[#ead8ca] bg-white/80" />
        ) : error || !profile ? (
          <div className="mt-6 rounded-3xl border border-[#ead8ca] bg-white p-10 text-center shadow-sm">
            <h1 className="font-serif text-3xl font-bold">Perfil no encontrado</h1>
            <p className="mt-2 text-sm text-[#68574f]">{error || "No existe un músico registrado con ese identificador."}</p>
          </div>
        ) : (
          <div className="mt-6 space-y-8">
            <section className="rounded-3xl border border-[#ead8ca] bg-white p-8 shadow-sm sm:p-10">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                <div className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-[#241814] font-serif text-3xl font-bold text-[#f3cbb4]">
                  {profile.displayName.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="font-serif text-4xl font-bold text-[#201816]">{profile.displayName}</h1>
                      {(profile.roles.includes("creator") || profile.roles.includes("admin")) ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f7ece4] px-3 py-1 text-xs font-bold text-[#8d3f21]">
                          <VerifiedOutlinedIcon sx={{ fontSize: 15 }} /> Creador verificado
                        </span>
                      ) : null}
                    </div>
                    {!profile.isOwnProfile ? (
                      <button
                        type="button"
                        disabled={followBusy}
                        onClick={() => void toggleFollow()}
                        className={
                          "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition disabled:opacity-50 " +
                          (profile.isFollowing
                            ? "border border-[#78a882] bg-[#edf8ef] text-[#2f6a3a]"
                            : "bg-[#8d3f21] text-white hover:bg-[#733217]")
                        }
                      >
                        <PersonAddAlt1RoundedIcon sx={{ fontSize: 16 }} />
                        {profile.isFollowing ? "Siguiendo canal" : "Seguir gratis"}
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#7f6b61]">@{profile.username}</p>
                  {profile.headline ? (
                    <p className="mt-3 text-base font-semibold text-[#8d3f21]">{profile.headline}</p>
                  ) : null}
                  {profile.bio ? (
                    <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-7 text-[#554640]">{profile.bio}</p>
                  ) : (
                    <p className="mt-3 text-sm italic text-[#8a776d]">Este músico aún no ha añadido una biografía pública.</p>
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-4 text-xs font-semibold text-[#6b584f]">
                    {profile.location ? (
                      <span className="inline-flex items-center gap-1">
                        <PlaceOutlinedIcon sx={{ fontSize: 15 }} className="text-[#8d3f21]" />
                        {profile.location}
                      </span>
                    ) : null}
                    {profile.websiteUrl ? (
                      <a
                        href={profile.websiteUrl.startsWith("http") ? profile.websiteUrl : `https://${profile.websiteUrl}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#8d3f21] hover:underline"
                      >
                        <LanguageRoundedIcon sx={{ fontSize: 15 }} />
                        Sitio web
                      </a>
                    ) : null}
                    {Object.entries(profile.socialLinks || {}).map(([network, url]) =>
                      url ? (
                        <a
                          key={network}
                          href={url.startsWith("http") ? url : `https://${url}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full border border-[#e3d2c6] bg-[#fffaf6] px-3 py-1 capitalize text-[#6e3a23] hover:border-[#8d3f21]"
                        >
                          {network}
                        </a>
                      ) : null,
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-4 border-t border-[#f0e4db] pt-6 text-center sm:max-w-lg sm:grid-cols-4 sm:text-left">
                <div>
                  <strong className="block font-serif text-2xl font-bold">{profile.stats.followersCount ?? 0}</strong>
                  <span className="text-xs text-[#78655b]">Seguidores</span>
                </div>
                <div>
                  <strong className="block font-serif text-2xl font-bold">{profile.stats.publishedWorks}</strong>
                  <span className="text-xs text-[#78655b]">Obras publicadas</span>
                </div>
                <div>
                  <strong className="block font-serif text-2xl font-bold">{profile.stats.favoritesCount}</strong>
                  <span className="text-xs text-[#78655b]">En su atril</span>
                </div>
                <div>
                  <strong className="block font-serif text-2xl font-bold">{profile.stats.commentsCount}</strong>
                  <span className="text-xs text-[#78655b]">Comentarios</span>
                </div>
              </div>

              {notice ? (
                <p className="mt-5 rounded-xl border border-[#dfb89f] bg-[#fff6ef] px-4 py-3 text-xs font-semibold text-[#8d3f21]">
                  {notice}
                </p>
              ) : null}

              {!profile.isOwnProfile && (profile.roles.includes("creator") || profile.roles.includes("admin")) ? (
                <details className="mt-6 rounded-2xl border border-[#ead8ca] bg-[#fffaf6] p-5">
                  <summary className="inline-flex cursor-pointer list-none items-center gap-2 text-sm font-bold text-[#8d3f21]">
                    <RateReviewOutlinedIcon fontSize="small" />
                    Encargar una canción o arreglo fácil a medida a {profile.displayName}
                  </summary>
                  <form onSubmit={submitCustomOrder} className="mt-4 grid gap-3 sm:grid-cols-3">
                    <label className="text-xs font-bold">
                      Canción u obra deseada
                      <input name="songTitle" required minLength={2} placeholder="Ej. Tema de película en versión fácil" className="mt-1 h-10 w-full rounded-lg border border-[#d8c8bc] bg-white px-3 text-xs" />
                    </label>
                    <label className="text-xs font-bold">
                      Instrumento
                      <input name="instrument" required minLength={2} placeholder="Ej. Guitarra acústica" className="mt-1 h-10 w-full rounded-lg border border-[#d8c8bc] bg-white px-3 text-xs" />
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-xs font-bold">
                        Nivel deseado
                        <select name="targetLevel" defaultValue="beginner" className="mt-1 h-10 w-full rounded-lg border border-[#d8c8bc] bg-white px-2 text-xs">
                          <option value="beginner">Fácil / Principiante</option>
                          <option value="intermediate">Intermedio</option>
                          <option value="advanced">Avanzado</option>
                        </select>
                      </label>
                      <label className="text-xs font-bold">
                        Presupuesto (USD)
                        <input name="budgetUsd" type="number" min={5} max={500} defaultValue={15} className="mt-1 h-10 w-full rounded-lg border border-[#d8c8bc] bg-white px-2 text-xs" />
                      </label>
                    </div>
                    <label className="text-xs font-bold sm:col-span-2">
                      Indicaciones para el creador
                      <input name="notes" required minLength={5} placeholder="Ej. Solo sé acordes básicos, me gustaría con tablatura sencilla..." className="mt-1 h-10 w-full rounded-lg border border-[#d8c8bc] bg-white px-3 text-xs" />
                    </label>
                    <div className="flex items-end">
                      <button type="submit" disabled={orderBusy} className="h-10 w-full rounded-lg bg-[#201816] px-4 text-xs font-bold text-white transition hover:bg-[#8d3f21] disabled:opacity-50">
                        {orderBusy ? "Enviando..." : "Enviar encargo"}
                      </button>
                    </div>
                  </form>
                </details>
              ) : null}
            </section>

            <section className="space-y-4">
              <h2 className="font-serif text-3xl font-bold">
                Catálogo publicado por {profile.displayName}
              </h2>
              {profile.works.length === 0 ? (
                <p className="rounded-2xl border border-[#ead8ca] bg-white/80 p-6 text-sm text-[#68574f]">
                  Aún no tiene obras publicadas en el catálogo público.
                </p>
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {profile.works.map((work) => (
                    <article key={work.id} className="flex flex-col justify-between rounded-3xl border border-[#e7d6c9] bg-white p-6 shadow-sm">
                      <div>
                        <span className="rounded-full bg-[#f7ece4] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[#8d3f21]">
                          {work.instrument} · {formatAccessTier(work.accessTier).label}
                        </span>
                        <Link href={`/obra/${work.slug}`}>
                          <h3 className="mt-3 font-serif text-2xl font-bold hover:text-[#8d3f21]">{work.title}</h3>
                        </Link>
                        <p className="mt-1 text-xs font-semibold text-[#8d3f21]">{work.composer}</p>
                        <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#5f514c]">{work.summary}</p>
                      </div>
                      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#f0e4db] pt-4">
                        <Link
                          href={`/workspace/${work.slug}`}
                          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#8d3f21] transition hover:underline"
                        >
                          <PlayArrowRoundedIcon sx={{ fontSize: 18 }} />
                          Abrir estudio →
                        </Link>
                        <Link
                          href={`/obra/${work.slug}`}
                          className="inline-flex items-center justify-center rounded-xl border border-[#d8c8bc] px-4 py-2 text-xs font-bold text-[#5e4940] transition hover:border-[#8d3f21] hover:text-[#8d3f21]"
                        >
                          Ficha editorial
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
