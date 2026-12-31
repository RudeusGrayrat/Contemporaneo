"use client";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import LanguageRoundedIcon from "@mui/icons-material/LanguageRounded";
import PersonAddAlt1RoundedIcon from "@mui/icons-material/PersonAddAlt1Rounded";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import { Cormorant_Garamond } from "next/font/google";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, use, useEffect, useState } from "react";
import {
  formatAccessTier,
  formatComposer,
  formatInstrument,
  formatLevel,
  formatPriceUsd,
} from "@/features/catalog/catalogHelpers";
import styles from "./perfil.module.css";

const editorialSerif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-editorial",
});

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

  const isCreator = Boolean(
    profile && (profile.roles.includes("creator") || profile.roles.includes("admin")),
  );

  return (
    <main className={`${styles.page} ${editorialSerif.variable}`}>
      <div className={styles.shell}>
        <Link href="/comunidad" className={styles.backLink}>
          <ArrowBackRoundedIcon sx={{ fontSize: 16 }} />
          Volver a la comunidad
        </Link>

        {loading ? (
          <div className={styles.skeleton} />
        ) : error || !profile ? (
          <div className={styles.notFoundCard}>
            <h1 className={styles.displayName}>Perfil no encontrado</h1>
            <p className="mt-2 text-sm text-[#6b584d]">
              {error || "No existe un músico registrado con ese identificador."}
            </p>
          </div>
        ) : (
          <>
            <section className={styles.dossierCard}>
              <div className={styles.headerLayout}>
                <div className={styles.monogram}>
                  {profile.displayName.slice(0, 1).toUpperCase()}
                </div>

                <div className="min-w-0 flex-1">
                  <div className={styles.nameRow}>
                    <div className={styles.nameGroup}>
                      <h1 className={styles.displayName}>{profile.displayName}</h1>
                      {isCreator ? (
                        <span className={styles.creatorBadge}>
                          <VerifiedOutlinedIcon sx={{ fontSize: 14 }} />
                          Creador verificado
                        </span>
                      ) : null}
                    </div>

                    {!profile.isOwnProfile ? (
                      <button
                        type="button"
                        disabled={followBusy}
                        onClick={() => void toggleFollow()}
                        className={profile.isFollowing ? styles.followingBtn : styles.primaryBtn}
                      >
                        <PersonAddAlt1RoundedIcon sx={{ fontSize: 16 }} />
                        {profile.isFollowing ? "✓ Siguiendo canal" : "Seguir gratis"}
                      </button>
                    ) : (
                      <Link href="/mi-cuenta" className={styles.outlineBtn}>
                        Editar perfil
                      </Link>
                    )}
                  </div>

                  <p className={styles.handle}>@{profile.username}</p>
                  {profile.headline ? <p className={styles.headline}>{profile.headline}</p> : null}
                  {profile.bio ? (
                    <p className={styles.bio}>{profile.bio}</p>
                  ) : (
                    <p className={styles.bioEmpty}>
                      Este músico aún no ha añadido una biografía pública.
                    </p>
                  )}

                  {profile.location ||
                  profile.websiteUrl ||
                  Object.values(profile.socialLinks || {}).some(Boolean) ? (
                    <div className={styles.metaLinks}>
                      {profile.location ? (
                        <span className="inline-flex items-center gap-1">
                          <PlaceOutlinedIcon sx={{ fontSize: 15, color: "#933a20" }} />
                          {profile.location}
                        </span>
                      ) : null}
                      {profile.websiteUrl ? (
                        <a
                          href={
                            profile.websiteUrl.startsWith("http")
                              ? profile.websiteUrl
                              : `https://${profile.websiteUrl}`
                          }
                          target="_blank"
                          rel="noreferrer"
                          className={styles.inlineAction}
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
                            className={styles.socialPill}
                          >
                            {network}
                          </a>
                        ) : null,
                      )}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className={styles.statsStrip}>
                <div className={styles.statItem}>
                  <strong className={styles.statValue}>{profile.stats.followersCount ?? 0}</strong>
                  <span className={styles.statLabel}>Seguidores</span>
                </div>
                <div className={styles.statItem}>
                  <strong className={styles.statValue}>{profile.stats.publishedWorks}</strong>
                  <span className={styles.statLabel}>Obras publicadas</span>
                </div>
                {profile.stats.favoritesCount > 0 ? (
                  <div className={styles.statItem}>
                    <strong className={styles.statValue}>{profile.stats.favoritesCount}</strong>
                    <span className={styles.statLabel}>En su atril</span>
                  </div>
                ) : null}
                {profile.stats.commentsCount > 0 ? (
                  <div className={styles.statItem}>
                    <strong className={styles.statValue}>{profile.stats.commentsCount}</strong>
                    <span className={styles.statLabel}>Comentarios</span>
                  </div>
                ) : null}
              </div>

              {notice ? (
                <p role="status" className={styles.notice}>
                  {notice}
                </p>
              ) : null}

              {!profile.isOwnProfile && isCreator ? (
                <details className={styles.commissionBox}>
                  <summary className={styles.commissionSummary}>
                    <RateReviewOutlinedIcon fontSize="small" />
                    Encargar una canción o arreglo a medida a {profile.displayName}
                  </summary>
                  <form onSubmit={submitCustomOrder} className={styles.commissionForm}>
                    <label className={styles.fieldLabel}>
                      Canción u obra deseada
                      <input
                        name="songTitle"
                        required
                        minLength={2}
                        placeholder="Ej. Tema de película en versión fácil"
                        className={styles.input}
                      />
                    </label>
                    <label className={styles.fieldLabel}>
                      Instrumento
                      <input
                        name="instrument"
                        required
                        minLength={2}
                        placeholder="Ej. Guitarra acústica"
                        className={styles.input}
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className={styles.fieldLabel}>
                        Nivel deseado
                        <select name="targetLevel" defaultValue="beginner" className={styles.input}>
                          <option value="beginner">Inicial</option>
                          <option value="intermediate">Intermedio</option>
                          <option value="advanced">Avanzado</option>
                        </select>
                      </label>
                      <label className={styles.fieldLabel}>
                        Presupuesto (USD)
                        <input
                          name="budgetUsd"
                          type="number"
                          min={5}
                          max={500}
                          defaultValue={15}
                          className={styles.input}
                        />
                      </label>
                    </div>
                    <label className={`${styles.fieldLabel} md:col-span-2`}>
                      Indicaciones para el creador
                      <input
                        name="notes"
                        required
                        minLength={5}
                        placeholder="Ej. Solo sé acordes básicos, me gustaría con tablatura sencilla..."
                        className={styles.input}
                      />
                    </label>
                    <div className="flex items-end">
                      <button
                        type="submit"
                        disabled={orderBusy}
                        className={`${styles.primaryBtn} w-full`}
                      >
                        {orderBusy ? "Enviando..." : "Enviar encargo"}
                      </button>
                    </div>
                  </form>
                </details>
              ) : null}
            </section>

            <section>
              <p className={styles.eyebrow}>Repertorio del artista</p>
              <h2 className={styles.sectionHeading}>
                Catálogo publicado por {profile.displayName}
              </h2>

              {profile.works.length === 0 ? (
                <p className={styles.emptyPanel}>
                  Aún no tiene obras publicadas en el catálogo público.
                </p>
              ) : (
                <div className={styles.worksGrid}>
                  {profile.works.map((work) => {
                    const access = formatAccessTier(work.accessTier);
                    const price = formatPriceUsd(work.priceCents);
                    const metaPill = [
                      formatInstrument(work.instrument),
                      formatLevel(work.level),
                      price && work.accessTier !== "free" ? `${access.label} · ${price}` : access.label,
                    ].join(" · ");

                    return (
                      <article key={work.id} className={styles.workCard}>
                        <div>
                          <span className={styles.workBadge}>{metaPill}</span>
                          <h3 className={styles.workTitle}>
                            <Link href={`/obra/${work.slug}`} className={styles.workTitleLink}>
                              {work.title}
                            </Link>
                          </h3>
                          <p className={styles.workComposer}>{formatComposer(work.composer)}</p>
                          <p className={styles.workSummary}>{work.summary}</p>
                        </div>

                        <div className={styles.workFooter}>
                          <Link href={`/workspace/${work.slug}`} className={styles.inlineAction}>
                            <PlayArrowRoundedIcon sx={{ fontSize: 18 }} />
                            Abrir estudio →
                          </Link>
                          <Link href={`/obra/${work.slug}`} className={styles.outlineBtn}>
                            Ficha editorial
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
