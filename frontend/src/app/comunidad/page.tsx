"use client";

import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import BookmarkBorderRoundedIcon from "@mui/icons-material/BookmarkBorderRounded";
import ChatBubbleOutlineRoundedIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import LibraryMusicOutlinedIcon from "@mui/icons-material/LibraryMusicOutlined";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import { Cormorant_Garamond } from "next/font/google";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatComposer, formatInstrument } from "@/features/catalog/catalogHelpers";
import styles from "./comunidad.module.css";

const editorialSerif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-editorial",
});

type CommunityOverview = {
  stats: {
    publishedWorks: number;
    composers: number;
    activeProfiles: number;
    visibleComments: number;
  };
  profiles: Array<{
    username: string;
    displayName: string;
    roles: string[];
    headline: string | null;
    location: string | null;
    bio: string | null;
    publishedWorks: number;
  }>;
  recentComments: Array<{
    id: string;
    body: string;
    createdAt: string;
    author: { username: string; displayName: string };
    work: { slug: string; title: string; composer: string };
  }>;
  featuredWorks: Array<{
    id: string;
    slug: string;
    title: string;
    composer: string;
    instrument: string;
    level: string;
    _count: { favorites: number; comments: number };
  }>;
};

const faqItems = [
  {
    q: "¿Cómo funciona el estudio musical interactivo?",
    a: "Cada obra publicada se abre en el estudio con partitura y guía visual generadas desde MusicXML. Puedes aislar pistas, cambiar el tempo, transportar semitonos y, si inicias sesión, guardar tu progreso, loops A–B y anotaciones por compás.",
  },
  {
    q: "¿Qué diferencia hay entre Membresía y Modo Creador?",
    a: "Son dos ejes independientes: la membresía (Plus o Pro) desbloquea la reproducción completa y descargas de obras premium; el modo Creador te permite subir tus propias obras y arreglos en Creator Studio sin costo de suscripción.",
  },
  {
    q: "¿Cómo se garantiza la calidad de las partituras?",
    a: "Toda carga atraviesa nuestro Quality Gate musical automatizado que comprueba estructura XML segura, tesitura física real de cada instrumento, programas General MIDI y transposición antes de pasar a revisión editorial.",
  },
];

export default function CommunityPage() {
  const [data, setData] = useState<CommunityOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/community/overview", { cache: "no-store" })
      .then(async (res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (active && payload) setData(payload);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className={`${styles.page} ${editorialSerif.variable}`}>
      <div className={styles.shell}>
        <section className={styles.hero}>
          <div className={styles.heroTop}>
            <div>
              <p className={styles.eyebrow}>Comunidad y ayuda · Contemporáneo</p>
              <h1 className={styles.title}>Comparte tu música</h1>
              <p className={styles.lead}>
                Conoce a intérpretes, docentes y arreglistas, publica tus partituras y dialoga
                alrededor de cada obra del catálogo.
              </p>
            </div>
            <div className={styles.heroActions}>
              <Link href="/mi-cuenta" className={styles.primaryBtn}>
                Completar mi perfil
              </Link>
              <Link href="/studio" className={styles.outlineBtn}>
                Publicar en Studio
                <ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />
              </Link>
            </div>
          </div>

          <div className={styles.statsStrip}>
            {[
              ["Obras publicadas", data?.stats.publishedWorks ?? "—"],
              ["Compositores", data?.stats.composers ?? "—"],
              ["Perfiles activos", data?.stats.activeProfiles ?? "—"],
              ["Notas recientes", data?.stats.visibleComments ?? "—"],
            ].map(([label, value]) => (
              <div key={String(label)} className={styles.statCell}>
                <strong className={styles.statValue}>{value}</strong>
                <span className={styles.statLabel}>{label}</span>
              </div>
            ))}
          </div>
        </section>

        <div className={styles.layoutGrid}>
          <div className={styles.mainCol}>
            <section>
              <p className={styles.eyebrow}>Directorio artístico</p>
              <h2 className={styles.sectionHeading}>Músicos y creadores</h2>

              {loading ? (
                <div className={styles.profilesGrid}>
                  <div className={styles.skeletonCard} />
                  <div className={styles.skeletonCard} />
                </div>
              ) : data?.profiles.length ? (
                <div className={styles.profilesGrid}>
                  {data.profiles.map((person) => {
                    const isCreator =
                      person.roles.includes("creator") || person.roles.includes("admin");
                    return (
                      <Link
                        key={person.username}
                        href={`/perfil/${person.username}`}
                        className={styles.profileCard}
                      >
                        <div>
                          <div className={styles.profileTop}>
                            <div className={styles.monogram}>
                              {person.displayName.slice(0, 1).toUpperCase()}
                            </div>
                            {isCreator ? (
                              <span className={styles.creatorBadge}>
                                <VerifiedOutlinedIcon sx={{ fontSize: 13 }} />
                                Creador
                              </span>
                            ) : null}
                          </div>
                          <h3 className={styles.profileName}>{person.displayName}</h3>
                          <p className={styles.profileHandle}>@{person.username}</p>
                          {person.headline ? (
                            <p className={styles.profileHeadline}>{person.headline}</p>
                          ) : null}
                          {person.bio ? <p className={styles.profileBio}>{person.bio}</p> : null}
                        </div>

                        <div className={styles.profileFooter}>
                          {person.publishedWorks > 0 ? (
                            <span className="inline-flex items-center gap-1">
                              <LibraryMusicOutlinedIcon sx={{ fontSize: 14 }} />
                              {person.publishedWorks}{" "}
                              {person.publishedWorks === 1 ? "obra" : "obras"}
                            </span>
                          ) : null}
                          {person.location ? (
                            <span className="inline-flex items-center gap-1">
                              <PlaceOutlinedIcon sx={{ fontSize: 14 }} />
                              {person.location}
                            </span>
                          ) : (
                            <span className={styles.inlineAction}>Ver perfil →</span>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <p className={styles.emptyPanel}>
                  Completa tu biografía en{" "}
                  <Link href="/mi-cuenta" className={styles.inlineAction}>
                    Mi cuenta
                  </Link>{" "}
                  para aparecer en el directorio público de músicos.
                </p>
              )}
            </section>

            {data?.featuredWorks.length ? (
              <section>
                <p className={styles.eyebrow}>En los atriles</p>
                <h2 className={styles.sectionHeading}>Obras destacadas del catálogo</h2>
                <div className={styles.worksList}>
                  {data.featuredWorks.map((work) => (
                    <article key={work.id} className={styles.workRow}>
                      <div className="min-w-0">
                        <Link href={`/obra/${work.slug}`} className={styles.workTitleLink}>
                          {work.title}
                        </Link>
                        <div className={styles.workMeta}>
                          <span className={styles.workComposer}>
                            {formatComposer(work.composer)}
                          </span>
                          <span>· {formatInstrument(work.instrument)}</span>
                          {work._count.favorites > 0 ? (
                            <span className={styles.mutedCount}>
                              <BookmarkBorderRoundedIcon sx={{ fontSize: 13 }} />
                              {work._count.favorites}
                            </span>
                          ) : null}
                          {work._count.comments > 0 ? (
                            <span className={styles.mutedCount}>
                              <ChatBubbleOutlineRoundedIcon sx={{ fontSize: 13 }} />
                              {work._count.comments}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <div className={styles.workRowActions}>
                        <Link
                          href={`/workspace/${work.slug}`}
                          className={styles.inlineAction}
                        >
                          Abrir estudio →
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}
          </div>

          <aside className={styles.asideCol}>
            <section className={styles.asidePanel}>
              <p className={styles.eyebrow}>Notas de estudio</p>
              <h2 className={styles.asideTitle}>Conversación reciente</h2>
              {data?.recentComments.length ? (
                <div className={styles.commentsList}>
                  {data.recentComments.map((comment) => (
                    <article key={comment.id} className={styles.commentItem}>
                      <div className={styles.commentHeader}>
                        <Link
                          href={`/perfil/${comment.author.username}`}
                          className={styles.commentAuthor}
                        >
                          {comment.author.displayName}
                        </Link>
                        <Link
                          href={`/obra/${comment.work.slug}`}
                          className={styles.commentWork}
                        >
                          {comment.work.title}
                        </Link>
                      </div>
                      <p className={styles.commentBody}>{comment.body}</p>
                      <div className={styles.commentFoot}>
                        <Link
                          href={`/obra/${comment.work.slug}`}
                          className={styles.inlineAction}
                        >
                          Ver en la ficha →
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className={styles.emptyPanel}>
                  Aún no hay comentarios publicados. Abre la ficha de cualquier obra en la{" "}
                  <Link href="/biblioteca" className={styles.inlineAction}>
                    biblioteca
                  </Link>{" "}
                  para inaugurar la conversación.
                </p>
              )}
            </section>

            <section className={styles.asidePanel}>
              <p className={styles.eyebrow}>Soporte</p>
              <h2 className={styles.asideTitle}>Guía rápida y ayuda</h2>
              <div className={styles.faqList}>
                {faqItems.map((item) => (
                  <details key={item.q} className={styles.faqItem}>
                    <summary className={styles.faqSummary}>
                      <span>{item.q}</span>
                      <span className={styles.faqMarker} aria-hidden="true">
                        +
                      </span>
                    </summary>
                    <p className={styles.faqAnswer}>{item.a}</p>
                  </details>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
