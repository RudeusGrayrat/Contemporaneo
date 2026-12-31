"use client";

import BookmarkBorderRoundedIcon from "@mui/icons-material/BookmarkBorderRounded";
import ChatBubbleOutlineRoundedIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";
import LibraryMusicOutlinedIcon from "@mui/icons-material/LibraryMusicOutlined";
import PeopleOutlineRoundedIcon from "@mui/icons-material/PeopleOutlineRounded";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import Link from "next/link";
import { useEffect, useState } from "react";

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
    a: "Cada obra publicada se abre en /workspace con partitura y tablatura generadas desde MusicXML. Puedes aislar pistas, cambiar el tempo, transportar semitonos y, si inicias sesión, guardar tu progreso, loops A–B y anotaciones por compás.",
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
    <main className="min-h-screen bg-[#fff9f4] px-6 pb-24 pt-28 text-[#201816] lg:px-10">
      <section className="mx-auto max-w-7xl space-y-12">
        <div className="rounded-2xl border border-[#ead8ca] bg-[#f6efe6] p-5 sm:p-9">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#efe0d5] px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#8d3f21]">
                <PeopleOutlineRoundedIcon sx={{ fontSize: 16 }} />
                Comunidad y ayuda
              </span>
              <h1 className="mt-4 font-serif text-4xl font-bold leading-tight sm:text-5xl">
                Comparte tu música
              </h1>
              <p className="mt-3 text-base leading-7 text-[#5f514c]">
                Conoce a otros músicos, publica tus arreglos y comparte cómo estudias cada obra.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/mi-cuenta"
                className="rounded-xl bg-[#8d3f21] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#733217]"
              >
                Completar mi perfil
              </Link>
              <Link
                href="/studio"
                className="rounded-xl border border-[#d8c8bc] bg-white px-5 py-3 text-sm font-bold text-[#201816] transition hover:border-[#8d3f21] hover:text-[#8d3f21]"
              >
                Compartir una creación
              </Link>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#e4d7cc] pt-5 lg:grid-cols-4">
            {[
              ["Obras publicadas", data?.stats.publishedWorks ?? "—"],
              ["Compositores", data?.stats.composers ?? "—"],
              ["Perfiles activos", data?.stats.activeProfiles ?? "—"],
              ["Notas recientes", data?.stats.visibleComments ?? "—"],
            ].map(([label, value]) => (
              <div key={String(label)} className="min-w-0">
                <strong className="block font-serif text-3xl font-bold text-[#201816]">{value}</strong>
                <span className="mt-1 block text-xs font-semibold uppercase tracking-[0.12em] text-[#7c675d]">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8d3f21]">Directorio artístico</p>
              <h2 className="mt-1 font-serif text-3xl font-bold">Músicos y creadores</h2>
            </div>

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {[1, 2].map((n) => (
                  <div key={n} className="h-44 animate-pulse rounded-3xl border border-[#ead8ca] bg-white/75" />
                ))}
              </div>
            ) : data?.profiles.length ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {data.profiles.map((person) => {
                  const isCreator = person.roles.includes("creator") || person.roles.includes("admin");
                  return (
                    <Link
                      key={person.username}
                      href={`/perfil/${person.username}`}
                      className="group flex flex-col justify-between rounded-3xl border border-[#e7d6c9] bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-[#c89278]"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#f7ece4] font-serif text-xl font-bold text-[#8d3f21]">
                            {person.displayName.slice(0, 1).toUpperCase()}
                          </div>
                          {isCreator ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#f7ece4] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#8d3f21]">
                              <VerifiedOutlinedIcon sx={{ fontSize: 13 }} /> Creador
                            </span>
                          ) : null}
                        </div>
                        <h3 className="mt-4 font-serif text-xl font-bold text-[#201816] group-hover:text-[#8d3f21]">
                          {person.displayName}
                        </h3>
                        <p className="text-xs font-semibold text-[#8a756b]">@{person.username}</p>
                        {person.headline ? (
                          <p className="mt-2 text-xs font-semibold text-[#4e3b33]">{person.headline}</p>
                        ) : null}
                        {person.bio ? (
                          <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#68574f]">{person.bio}</p>
                        ) : null}
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-[#f0e4db] pt-3 text-xs text-[#7c685e]">
                        <span className="inline-flex items-center gap-1">
                          <LibraryMusicOutlinedIcon sx={{ fontSize: 14 }} />
                          {person.publishedWorks} {person.publishedWorks === 1 ? "obra" : "obras"}
                        </span>
                        {person.location ? (
                          <span className="inline-flex items-center gap-1">
                            <PlaceOutlinedIcon sx={{ fontSize: 14 }} />
                            {person.location}
                          </span>
                        ) : (
                          <span className="font-bold text-[#8d3f21]">Ver perfil →</span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-2xl border border-[#ead8ca] bg-white p-6 text-sm text-[#68574f]">
                Completa tu biografía en Mi Cuenta para aparecer en el directorio público de músicos.
              </p>
            )}

            {data?.featuredWorks.length ? (
              <div className="pt-4">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8d3f21]">En los atriles</p>
                <h2 className="mt-1 font-serif text-2xl font-bold">Obras destacadas del catálogo</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {data.featuredWorks.map((work) => (
                    <Link
                      key={work.id}
                      href={`/obra/${work.slug}`}
                      className="rounded-2xl border border-[#e7d6c9] bg-white p-4 transition hover:border-[#8d3f21]"
                    >
                      <strong className="block font-serif text-lg text-[#201816]">{work.title}</strong>
                      <span className="text-xs font-semibold text-[#8d3f21]">{work.composer}</span>
                      <div className="mt-3 flex items-center justify-between text-[11px] text-[#78655c]">
                        <span>{work.instrument}</span>
                        {work._count.favorites > 0 || work._count.comments > 0 ? (
                          <span className="inline-flex items-center gap-3">
                            {work._count.favorites > 0 ? (
                              <span className="inline-flex items-center gap-1">
                                <BookmarkBorderRoundedIcon sx={{ fontSize: 13 }} /> {work._count.favorites}
                              </span>
                            ) : null}
                            {work._count.comments > 0 ? (
                              <span className="inline-flex items-center gap-1">
                                <ChatBubbleOutlineRoundedIcon sx={{ fontSize: 13 }} /> {work._count.comments}
                              </span>
                            ) : null}
                          </span>
                        ) : (
                          <span className="font-semibold text-[#8d3f21]">Ver ficha →</span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          <aside className="space-y-6">
            <section className="rounded-3xl border border-[#ead8ca] bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <ChatBubbleOutlineRoundedIcon fontSize="small" className="text-[#8d3f21]" />
                <h2 className="font-serif text-2xl font-bold">Conversación reciente</h2>
              </div>
              {data?.recentComments.length ? (
                <div className="mt-4 space-y-3">
                  {data.recentComments.map((comment) => (
                    <article key={comment.id} className="rounded-2xl border border-[#f0e4db] bg-[#fffdfb] p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <Link href={`/perfil/${comment.author.username}`} className="font-bold text-[#201816] hover:text-[#8d3f21]">
                          {comment.author.displayName}
                        </Link>
                        <Link href={`/obra/${comment.work.slug}`} className="font-semibold text-[#8d3f21] hover:underline">
                          {comment.work.title}
                        </Link>
                      </div>
                      <p className="mt-2 line-clamp-3 leading-5 text-[#584740]">{comment.body}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-xs leading-6 text-[#6f5d54]">
                  Aún no hay comentarios publicados. Abre la ficha editorial de cualquier obra en la biblioteca para inaugurar la conversación.
                </p>
              )}
            </section>

            <section className="rounded-3xl border border-[#ead8ca] bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <HelpOutlineRoundedIcon fontSize="small" className="text-[#8d3f21]" />
                <h2 className="font-serif text-2xl font-bold">Guía rápida y ayuda</h2>
              </div>
              <div className="mt-4 divide-y divide-[#f0e4db]">
                {faqItems.map((item) => (
                  <details key={item.q} className="group py-3 first:pt-0 last:pb-0">
                    <summary className="cursor-pointer list-none text-sm font-bold text-[#201816] group-open:text-[#8d3f21]">
                      {item.q}
                    </summary>
                    <p className="mt-2 text-xs leading-6 text-[#5f514c]">{item.a}</p>
                  </details>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </section>
    </main>
  );
}
