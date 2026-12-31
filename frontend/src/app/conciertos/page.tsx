"use client";

import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import GraphicEqRoundedIcon from "@mui/icons-material/GraphicEqRounded";
import LiveTvOutlinedIcon from "@mui/icons-material/LiveTvOutlined";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import NotificationsActiveOutlinedIcon from "@mui/icons-material/NotificationsActiveOutlined";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import Image from "next/image";
import Link from "next/link";
import { when, type Concert } from "@/lib/commerce";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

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
    schedule: "Ciclo Inaugural · Sala Virtual",
    duration: "65 min · Partitura interactiva de 6 pistas",
    description:
      "Análisis en vivo del balance entre flauta, clarinete en Sib, cuerdas y piano a dos pentagramas. Los asistentes pueden seguir y silenciar cada instrumento en tiempo real desde el estudio.",
    relatedWorkSlug: "aurora-de-cristal",
    relatedWorkLabel: "Preparar partitura: Aurora de Cristal",
    access: "Abierto a toda la comunidad",
  },
  {
    id: "estudio-tecnica",
    category: "Clase magistral de interpretación",
    title: "Articulación, polifonía y fraseo en Estudio Contemporáneo",
    presenter: "Dirección Musical Contemporáneo",
    schedule: "Sesión de estudio guiada",
    duration: "50 min · Incluye práctica con loops A–B",
    description:
      "Cómo construir sesiones de estudio eficientes combinando reducción gradual de velocidad, transporte de lectura y anotaciones por compás sobre ediciones verificadas.",
    relatedWorkSlug: "contemporaneo-demo",
    relatedWorkLabel: "Abrir partitura: Estudio Contemporáneo",
    access: "Miembros Plus y Pro",
  },
  {
    id: "taller-musicxml",
    category: "Taller para compositores y arreglistas",
    title: "De la idea al Quality Gate: edición profesional en MusicXML 4",
    presenter: "Equipo de Curaduría Editorial",
    schedule: "Encuentro para creadores",
    duration: "45 min · Demostración en Creator Studio",
    description:
      "Buenas prácticas de tesituras físicas, transposición de instrumentos en Sib/La, asignación General MIDI y preparación de arreglos derivados sin alterar el original autoritativo.",
    relatedWorkSlug: "aurora-de-cristal",
    relatedWorkLabel: "Inspeccionar edición de referencia",
    access: "Creadores y postulantes",
  },
];

const formats = [
  {
    icon: <MenuBookRoundedIcon />,
    title: "Atril sincronizado",
    text: "Cada concierto o clase se vincula directamente con una edición real de la biblioteca para estudiar antes, durante y después del encuentro.",
  },
  {
    icon: <GraphicEqRoundedIcon />,
    title: "Escucha analítica",
    text: "Aísla voces internas, revisa entradas de cámara y compara articulaciones con el motor multipista de Contemporáneo.",
  },
  {
    icon: <LiveTvOutlinedIcon />,
    title: "Diálogo con los autores",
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
    <main className="min-h-screen bg-[#fff9f4] pb-24 pt-28 text-[#201816]">
      <section className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="relative overflow-hidden rounded-3xl border border-[#ead8ca] bg-[#1e1411] text-[#fff9f4] shadow-2xl">
          <div className="grid lg:grid-cols-[1.15fr_0.85fr]">
            <div className="relative z-10 p-8 sm:p-12 lg:p-14">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#f1c4aa]">
                <LiveTvOutlinedIcon sx={{ fontSize: 15 }} />
                Sala de Cámara &amp; Clases Magistrales
              </span>
              <h1 className="mt-5 font-serif text-4xl font-bold leading-[1.06] sm:text-5xl lg:text-6xl">
                Conciertos comentados con la partitura en tus manos
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-[#e3cfc2]">
                Un ciclo curado de recitales íntimos, lecturas de ensamble y sesiones de estudio donde la escucha en vivo dialoga directamente con nuestras ediciones interactivas.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/workspace/aurora-de-cristal"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#e6b99f] px-6 py-3.5 text-sm font-bold text-[#201816] transition hover:bg-[#f3ceb8]"
                >
                  <PlayArrowRoundedIcon fontSize="small" />
                  Ensayar obra inaugural
                </Link>
                <Link
                  href="/biblioteca"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/20"
                >
                  Ver repertorio publicado
                </Link>
              </div>
            </div>

            <div className="relative min-h-[280px] lg:min-h-full">
              <Image
                src="/hero-cello.webp"
                alt="Intérprete de cuerdas en sesión acústica"
                fill
                sizes="(min-width: 1024px) 42vw, 100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-[linear-gradient(90deg,#1e1411_0%,rgba(30,20,17,0.35)_45%,rgba(30,20,17,0.1)_100%)]" />
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {formats.map((item) => (
            <article key={item.title} className="rounded-3xl border border-[#ead8ca] bg-white/90 p-6 shadow-sm">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#f7ece4] text-[#8d3f21]">
                {item.icon}
              </span>
              <h2 className="mt-4 font-serif text-xl font-bold text-[#201816]">{item.title}</h2>
              <p className="mt-2 text-sm leading-6 text-[#5f514c]">{item.text}</p>
            </article>
          ))}
        </div>

        {unavailable ? (
          <p
            role="status"
            className="mt-6 rounded-2xl border border-[#e3c8b2] bg-[#fbf1e6] px-5 py-3.5 text-sm text-[#6b3c21]"
          >
            No pudimos cargar la agenda en directo. Vuelve a intentarlo más tarde.
          </p>
        ) : null}

        {events.length > 0 ? (
          <section className="mt-10">
            <h2 className="font-serif text-3xl font-bold">Agenda confirmada</h2>
            <p className="mt-2 text-sm text-[#6b584e]">
              Horas locales · Tus favoritos se guardan en este dispositivo.
            </p>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {events.map((e) => (
                <article
                  key={e.id}
                  className="rounded-2xl border border-[#e9d7c8] bg-white p-6 shadow-sm"
                >
                  <time dateTime={e.startsAt} className="text-sm font-semibold text-[#8d3f21]">
                    {when(e.startsAt)}
                  </time>
                  <h3 className="mt-3 font-serif text-2xl font-bold">{e.title}</h3>
                  <p className="mt-1 text-sm text-[#5f514c]">{e.presenter}</p>
                  <div className="mt-5 flex flex-wrap items-center gap-4">
                    {e.link ? (
                      <a
                        href={e.link}
                        rel="noopener noreferrer"
                        target="_blank"
                        className="rounded-xl bg-[#8d3f21] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#733217]"
                      >
                        Ver evento ↗
                      </a>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => toggleInterest(e.id)}
                      className="text-sm font-bold text-[#8d3f21] hover:underline"
                      aria-pressed={interestedIds.includes(e.id)}
                    >
                      {interestedIds.includes(e.id) ? "✓ Guardado" : "Me interesa"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}
        <div className="mt-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8d3f21]">Programación editorial</p>
              <h2 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">Próximas sesiones en preparación</h2>
            </div>
            <span className="rounded-full border border-[#dfd0c5] bg-white px-4 py-1.5 text-xs font-semibold text-[#6c5950]">
              Transmisiones en etapa de programación · Repertorio ya disponible en estudio
            </span>
          </div>

          <div className="mt-7 grid gap-6 lg:grid-cols-3">
            {upcomingSessions.map((session) => {
              const marked = interestedIds.includes(session.id);
              return (
                <article
                  key={session.id}
                  className="flex flex-col justify-between rounded-3xl border border-[#e7d6c9] bg-white p-7 shadow-[0_10px_28px_rgba(64,38,24,0.05)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="rounded-full bg-[#f7ece4] px-3 py-1 font-bold text-[#8d3f21]">
                        {session.access}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#7b675d]">
                        <CalendarMonthOutlinedIcon sx={{ fontSize: 15 }} />
                        {session.schedule}
                      </span>
                    </div>

                    <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-[#9a573a]">
                      {session.category}
                    </p>
                    <h3 className="mt-1.5 font-serif text-2xl font-bold leading-snug text-[#201816]">
                      {session.title}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-[#6c584e]">
                      {session.presenter} · {session.duration}
                    </p>
                    <p className="mt-3 text-sm leading-6 text-[#5f514c]">{session.description}</p>
                  </div>

                  <div className="mt-6 space-y-2.5 border-t border-[#f0e4db] pt-5">
                    <Link
                      href={`/workspace/${session.relatedWorkSlug}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#201816] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#8d3f21]"
                    >
                      <PlayArrowRoundedIcon sx={{ fontSize: 16 }} />
                      {session.relatedWorkLabel}
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleInterest(session.id)}
                      className={
                        "inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition " +
                        (marked
                          ? "border-[#78a882] bg-[#edf8ef] text-[#2f6a3a]"
                          : "border-[#dfd0c5] bg-[#fffaf6] text-[#6b554a] hover:border-[#8d3f21] hover:text-[#8d3f21]")
                      }
                    >
                      {marked ? (
                        <>
                          <CheckCircleOutlineRoundedIcon sx={{ fontSize: 16 }} />
                          Interés registrado en este navegador
                        </>
                      ) : (
                        <>
                          <NotificationsActiveOutlinedIcon sx={{ fontSize: 16 }} />
                          Me interesa asistir
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
