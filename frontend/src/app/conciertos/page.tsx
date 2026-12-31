"use client";

import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import GraphicEqRoundedIcon from "@mui/icons-material/GraphicEqRounded";
import LiveTvOutlinedIcon from "@mui/icons-material/LiveTvOutlined";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import NotificationsActiveOutlinedIcon from "@mui/icons-material/NotificationsActiveOutlined";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import { Cormorant_Garamond } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { when, type Concert } from "@/lib/commerce";
import styles from "./conciertos.module.css";

const editorialSerif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-editorial",
});

function getSaved() {
  try {
    return localStorage.getItem("ct.concerts") || "[]";
  } catch {
    return "[]";
  }
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("ct-concerts", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("ct-concerts", listener);
  };
}

const upcomingSessions = [
  {
    id: "aurora-lectura",
    category: "Ensayo abierto con partitura sincronizada",
    title: "Lectura de cámara: Aurora de Cristal (Sexteto)",
    presenter: "Ensamble Editorial Contemporáneo",
    schedule: "Ciclo inaugural · Sala virtual",
    duration: "65 min · 6 pistas interactivas",
    description:
      "Análisis en vivo del balance entre flauta, clarinete en Sib, cuerdas y piano a dos pentagramas. Podrás seguir y silenciar cada instrumento en tiempo real desde el estudio.",
    relatedWorkSlug: "aurora-de-cristal",
    relatedWorkLabel: "Preparar Aurora de Cristal",
    access: "Comunidad",
  },
  {
    id: "estudio-tecnica",
    category: "Clase magistral de interpretación",
    title: "Articulación, polifonía y fraseo en Estudio Contemporáneo",
    presenter: "Dirección Musical Contemporáneo",
    schedule: "Sesión de estudio guiada",
    duration: "50 min · Loops A–B",
    description:
      "Cómo construir sesiones eficientes combinando reducción gradual de velocidad, transporte de lectura y anotaciones por compás sobre ediciones verificadas.",
    relatedWorkSlug: "contemporaneo-demo",
    relatedWorkLabel: "Abrir Estudio Contemporáneo",
    access: "Plus y Pro",
  },
  {
    id: "taller-musicxml",
    category: "Taller para compositores y arreglistas",
    title: "De la idea al Quality Gate: edición en MusicXML 4",
    presenter: "Equipo de Curaduría Editorial",
    schedule: "Encuentro para creadores",
    duration: "45 min · Creator Studio",
    description:
      "Buenas prácticas de tesituras físicas, transposición de instrumentos en Sib/La, asignación General MIDI y preparación de arreglos derivados sin alterar el original.",
    relatedWorkSlug: "aurora-de-cristal",
    relatedWorkLabel: "Inspeccionar edición de referencia",
    access: "Creadores",
  },
];

const formats = [
  {
    icon: <MenuBookRoundedIcon fontSize="small" />,
    title: "Atril sincronizado",
    text: "Cada recital o clase se vincula directamente con una edición real de la biblioteca para estudiar antes, durante y después.",
  },
  {
    icon: <GraphicEqRoundedIcon fontSize="small" />,
    title: "Escucha analítica",
    text: "Aísla voces internas, revisa entradas de cámara y compara articulaciones con el motor multipista de Contemporáneo.",
  },
  {
    icon: <LiveTvOutlinedIcon fontSize="small" />,
    title: "Diálogo con autores",
    text: "Espacios íntimos para conversar con compositores y arreglistas sobre decisiones editoriales y criterios estéticos.",
  },
];

export default function ConcertsPage() {
  const saved = useSyncExternalStore(subscribe, getSaved, () => "[]");
  const interestedIds = useMemo<string[]>(() => {
    try {
      const ids = JSON.parse(saved);
      return Array.isArray(ids) ? ids : [];
    } catch {
      return [];
    }
  }, [saved]);
  const [events, setEvents] = useState<Concert[]>([]);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    fetch("/api/memberships/events", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw Error();
        setEvents(await r.json());
      })
      .catch(() => setUnavailable(true));
  }, []);

  function toggleInterest(id: string) {
    const next = interestedIds.includes(id)
      ? interestedIds.filter((i) => i !== id)
      : [...interestedIds, id];

    try {
      localStorage.setItem("ct.concerts", JSON.stringify(next));
      window.dispatchEvent(new Event("ct-concerts"));
    } catch {
      setUnavailable(true);
    }
  }

  return (
    <main className={`${styles.page} ${editorialSerif.variable}`}>
      <div className={styles.shell}>
        <section className={styles.hero}>
          <div className={styles.heroGrid}>
            <div className={styles.heroBody}>
              <p className={styles.heroEyebrow}>
                <LiveTvOutlinedIcon sx={{ fontSize: 15 }} />
                Sala de cámara y clases magistrales
              </p>
              <h1 className={styles.heroTitle}>
                Conciertos comentados con la partitura en tus manos
              </h1>
              <p className={styles.heroLead}>
                Un ciclo curado de recitales íntimos, lecturas de ensamble y sesiones de estudio
                donde la escucha dialoga directamente con nuestras ediciones interactivas.
              </p>
              <div className={styles.heroActions}>
                <Link href="/workspace/aurora-de-cristal" className={styles.heroPrimaryBtn}>
                  <PlayArrowRoundedIcon fontSize="small" />
                  Ensayar obra inaugural
                </Link>
                <Link href="/biblioteca" className={styles.heroSecondaryBtn}>
                  Explorar biblioteca
                </Link>
              </div>
            </div>

            <div className={styles.heroMedia}>
              <Image
                src="/hero-cello.webp"
                alt="Intérprete de cuerdas en sesión acústica"
                fill
                priority
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="object-cover"
              />
              <div className={styles.heroVeil} />
            </div>
          </div>
        </section>

        <section className={styles.pillarsStrip} aria-label="Formato de las sesiones">
          {formats.map((item) => (
            <article key={item.title} className={styles.pillarItem}>
              <span className={styles.pillarIcon}>{item.icon}</span>
              <h2 className={styles.pillarTitle}>{item.title}</h2>
              <p className={styles.pillarText}>{item.text}</p>
            </article>
          ))}
        </section>

        {unavailable ? (
          <p role="status" className={styles.errorNote}>
            No pudimos cargar la agenda en directo. Vuelve a intentarlo más tarde.
          </p>
        ) : null}

        {events.length > 0 ? (
          <section>
            <div className={styles.sectionHeader}>
              <div>
                <p className={styles.eyebrow}>Programa oficial</p>
                <h2 className={styles.sectionHeading}>Agenda confirmada</h2>
              </div>
              <span className={styles.statusNote}>
                Horas locales · Favoritos guardados en este navegador
              </span>
            </div>

            <div className={styles.programList}>
              {events.map((event) => {
                const marked = interestedIds.includes(event.id);
                return (
                  <article key={event.id} className={styles.programRow}>
                    <div>
                      <time dateTime={event.startsAt} className={styles.programDate}>
                        {when(event.startsAt)}
                      </time>
                      <h3 className={styles.programTitle}>{event.title}</h3>
                      <p className={styles.programPresenter}>{event.presenter}</p>
                    </div>
                    <div className={styles.programActions}>
                      {event.link ? (
                        <a
                          href={event.link}
                          rel="noopener noreferrer"
                          target="_blank"
                          className={styles.primaryBtn}
                        >
                          Ver evento ↗
                        </a>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => toggleInterest(event.id)}
                        aria-pressed={marked}
                        className={`${styles.interestBtn} ${marked ? styles.interestBtnSaved : ""}`}
                        style={{ width: "auto" }}
                      >
                        {marked ? (
                          <>
                            <CheckCircleOutlineRoundedIcon sx={{ fontSize: 16 }} />
                            Guardado
                          </>
                        ) : (
                          "Me interesa"
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}

        <section>
          <div className={styles.sectionHeader}>
            <div>
              <p className={styles.eyebrow}>Programación editorial</p>
              <h2 className={styles.sectionHeading}>Ciclos en preparación</h2>
            </div>
            <span className={styles.statusNote}>
              Transmisiones en programación · Partituras ya disponibles
            </span>
          </div>

          <div className={styles.sessionsGrid}>
            {upcomingSessions.map((session) => {
              const marked = interestedIds.includes(session.id);
              return (
                <article key={session.id} className={styles.sessionCard}>
                  <div>
                    <div className={styles.sessionMeta}>
                      <span className={styles.accessPill}>{session.access}</span>
                      <span className={styles.scheduleLabel}>
                        <CalendarMonthOutlinedIcon sx={{ fontSize: 14 }} />
                        {session.schedule}
                      </span>
                    </div>

                    <p className={styles.categoryLabel}>{session.category}</p>
                    <h3 className={styles.sessionTitle}>{session.title}</h3>
                    <p className={styles.sessionPresenter}>
                      {session.presenter} · {session.duration}
                    </p>
                    <p className={styles.sessionDesc}>{session.description}</p>
                  </div>

                  <div className={styles.sessionFooter}>
                    <Link
                      href={`/workspace/${session.relatedWorkSlug}`}
                      className={styles.inlineAction}
                    >
                      {session.relatedWorkLabel}
                      <ArrowForwardRoundedIcon sx={{ fontSize: 15 }} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleInterest(session.id)}
                      aria-pressed={marked}
                      className={`${styles.interestBtn} ${marked ? styles.interestBtnSaved : ""}`}
                    >
                      {marked ? (
                        <>
                          <CheckCircleOutlineRoundedIcon sx={{ fontSize: 16 }} />
                          Interés guardado
                        </>
                      ) : (
                        <>
                          <NotificationsActiveOutlinedIcon sx={{ fontSize: 15 }} />
                          Me interesa asistir
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
