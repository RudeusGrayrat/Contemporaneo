"use client";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import ClearRoundedIcon from "@mui/icons-material/ClearRounded";
import MusicNoteRoundedIcon from "@mui/icons-material/MusicNoteRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  formatInstrumentEs,
  formatOrderStatus,
  formatQualityStatus,
  formatStudioAccess,
  formatStudioLevel,
  formatStudioStatus,
  plural,
} from "../musicXmlClientParser";
import type { StudioWork } from "../types";
import UploadWorkWizard from "./UploadWorkWizard";
import WorkManageDrawer from "./WorkManageDrawer";
import styles from "./studio.module.css";

type SessionUser = { roles: string[]; displayName: string };
type ApiError = { error?: string; message?: string | string[] };
type StudioTab = "all" | "drafts" | "earnings";
type StatusFilter = "all" | "published" | "draft" | "review" | "blocked";

type CreatorEconomySummary = {
  followersCount: number;
  revenueShareBps: number;
  minPayoutCents: number;
  canRequestPayout: boolean;
  earnings: {
    directSalesCount: number;
    directGrossCents: number;
    directNetCents: number;
    completedOrdersNetCents: number;
    estimatedPoolShareCents: number;
    poolSharePercent: number;
    availableBalanceCents: number;
  };
  orders: Array<{
    id: string;
    songTitle: string;
    instrument: string;
    targetLevel: string;
    notes: string;
    budgetCents: number;
    creatorShareCents: number;
    status: string;
    requester: { displayName: string; username: string };
  }>;
};

function errorMessage(payload: ApiError) {
  if (Array.isArray(payload.message)) return payload.message.join(" ");
  return payload.message || payload.error || "No se pudo completar la operación.";
}

async function jsonRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store" });
  const payload = (await response.json().catch(() => ({}))) as T & ApiError;
  if (!response.ok) throw new Error(errorMessage(payload));
  return payload;
}

function statusPillClass(status: string) {
  if (status === "published") return `${styles.pill} ${styles.pillPublished}`;
  if (status === "review") return `${styles.pill} ${styles.pillReview}`;
  if (status === "blocked") return `${styles.pill} ${styles.pillBlocked}`;
  return `${styles.pill} ${styles.pillDraft}`;
}

function getWorkSummaryMeta(work: StudioWork) {
  const firstEd = work.editions[0];
  const latestVer = firstEd?.versions[0];
  const qualityStatus = latestVer?.validationReport.quality?.status ?? latestVer?.validationStatus;
  const partCount = firstEd?.parts.length ?? 0;
  const measureCount = firstEd?.parts.length
    ? Math.max(...firstEd.parts.map((p) => p.measureCount))
    : latestVer?.validationReport.score?.measures ?? 0;
  return { hasVersion: work.editions.some((e) => e.versions.length > 0), qualityStatus, partCount, measureCount };
}

export default function CreatorStudio() {
  const [works, setWorks] = useState<StudioWork[]>([]);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [economy, setEconomy] = useState<CreatorEconomySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"home" | "wizard">("home");
  const [tab, setTab] = useState<StudioTab>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedWorkId, setSelectedWorkId] = useState<string | null>(null);
  const [actionId, setActionId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [catalog, session, eco] = await Promise.all([
        jsonRequest<{ works: StudioWork[] }>("/api/studio/works"),
        jsonRequest<{ user: SessionUser }>("/api/auth/me"),
        jsonRequest<CreatorEconomySummary>("/api/economy/creator/summary").catch(() => null),
      ]);
      setWorks(catalog.works);
      setUser(session.user);
      if (eco) setEconomy(eco);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo cargar tu estudio.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      try {
        const [catalog, session, eco] = await Promise.all([
          jsonRequest<{ works: StudioWork[] }>("/api/studio/works"),
          jsonRequest<{ user: SessionUser }>("/api/auth/me"),
          jsonRequest<CreatorEconomySummary>("/api/economy/creator/summary").catch(() => null),
        ]);
        if (!active) return;
        setWorks(catalog.works);
        setUser(session.user);
        if (eco) setEconomy(eco);
      } catch (caught) {
        if (active) {
          setError(caught instanceof Error ? caught.message : "No se pudo cargar tu estudio.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialLoad();
    return () => {
      active = false;
    };
  }, []);

  async function transition(work: StudioWork, action: "submit" | "publish" | "reopen") {
    setActionId(work.id + action);
    setError("");
    setNotice("");
    try {
      await jsonRequest(`/api/studio/works/${work.id}/${action}`, {
        method: action === "publish" ? "PATCH" : "POST",
      });
      setNotice(
        action === "publish"
          ? `«${work.title}» ya está publicada en la biblioteca.`
          : action === "reopen"
            ? `«${work.title}» se reabrió como borrador. Ya puedes editar sus versiones o añadir ediciones.`
            : `«${work.title}» fue enviada a revisión editorial.`,
      );
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo cambiar el estado.");
    } finally {
      setActionId("");
    }
  }

  const isAdmin = user?.roles.includes("admin") ?? false;
  const draftAndReviewCount = useMemo(
    () => works.filter((w) => w.status !== "published").length,
    [works],
  );

  const visibleWorks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return works.filter((work) => {
      if (tab === "drafts" && work.status === "published") return false;
      if (statusFilter !== "all" && work.status !== statusFilter) return false;
      if (!q) return true;
      return (
        work.title.toLowerCase().includes(q) ||
        work.composer.toLowerCase().includes(q) ||
        work.instrument.toLowerCase().includes(q)
      );
    });
  }, [search, statusFilter, tab, works]);

  const selectedWork = selectedWorkId ? works.find((w) => w.id === selectedWorkId) ?? null : null;

  const minPayoutCents = economy?.minPayoutCents ?? 2500;
  const balanceCents = economy?.earnings.availableBalanceCents ?? 0;
  const payoutProgress = Math.min(100, Math.round((balanceCents / Math.max(1, minPayoutCents)) * 100));

  if (mode === "wizard") {
    return (
      <div className={styles.studioRoot}>
        <UploadWorkWizard
          isAdmin={isAdmin}
          onCancel={() => setMode("home")}
          onCompleted={async (createdWorkId, msg) => {
            setMode("home");
            setNotice(msg);
            await load();
            setSelectedWorkId(createdWorkId);
          }}
        />
      </div>
    );
  }

  return (
    <div className={styles.studioRoot}>
      {/* Cabecera compacta */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#e4d6c9] pb-6 md:flex-row md:items-end">
        <div>
          <p className={styles.eyebrow}>Estudio del creador</p>
          <h1 className={`${styles.serifHeading} mt-1.5 text-4xl font-bold text-[#241612]`}>
            Tu taller musical
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[#6b584d]">
            Sube partituras MusicXML, gestiona ediciones y arreglos, y sigue el rendimiento de tus obras.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/laboratorio-partituras" className={styles.secondaryBtn}>
            Laboratorio de partituras
          </Link>
          <button
            type="button"
            onClick={() => {
              setNotice("");
              setError("");
              setMode("wizard");
            }}
            className={styles.primaryBtn}
          >
            <AddRoundedIcon sx={{ fontSize: 19 }} />
            Subir partitura
          </button>
        </div>
      </header>

      {error ? (
        <div role="alert" className="mt-5 rounded-xl border border-[#e3b8ad] bg-[#fdf1ed] px-4 py-3 text-sm font-medium text-[#8a3023]">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div role="status" className="mt-5 rounded-xl border border-[#c5ddc9] bg-[#eef7ef] px-4 py-3 text-sm font-medium text-[#2b6536]">
          {notice}
        </div>
      ) : null}

      {/* Franja compacta de 4 KPIs */}
      {economy ? (
        <section className={`${styles.kpiGrid} mt-6`} aria-label="Resumen de monetización">
          <div className={styles.kpiCard}>
            <span className="text-xs font-medium text-[#6f5c52]">Seguidores del canal</span>
            <strong className="mt-1 block text-2xl font-bold text-[#241612] tabular-nums">
              {economy.followersCount}
            </strong>
            <span className="text-[11px] text-[#837167]">Lectores y músicos suscritos</span>
          </div>
          <div className={styles.kpiCard}>
            <span className="text-xs font-medium text-[#6f5c52]">
              Ventas sueltas (tu {Math.round(economy.revenueShareBps / 100)}%)
            </span>
            <strong className="mt-1 block text-2xl font-bold text-[#241612] tabular-nums">
              ${(economy.earnings.directNetCents / 100).toFixed(2)} USD
            </strong>
            <span className="text-[11px] text-[#837167]">
              {plural(economy.earnings.directSalesCount, "obra vendida", "obras vendidas")}
            </span>
          </div>
          <div className={styles.kpiCard}>
            <span className="text-xs font-medium text-[#6f5c52]">
              Fondo de membresías ({economy.earnings.poolSharePercent}%)
            </span>
            <strong className="mt-1 block text-2xl font-bold text-[#241612] tabular-nums">
              ${(economy.earnings.estimatedPoolShareCents / 100).toFixed(2)} USD
            </strong>
            <span className="text-[11px] text-[#837167]">Reparto mensual por uso</span>
          </div>
          <div className={styles.kpiCard}>
            <span className="text-xs font-medium text-[#6f5c52]">
              Saldo disponible (mín. ${(minPayoutCents / 100).toFixed(0)})
            </span>
            <strong className="mt-1 block text-2xl font-bold text-[#933a20] tabular-nums">
              ${(balanceCents / 100).toFixed(2)} USD
            </strong>
            <div className={styles.progressTrack} aria-hidden="true">
              <div className={styles.progressFill} style={{ width: `${payoutProgress}%` }} />
            </div>
            <span className="mt-1 block text-[11px] text-[#7a685e]">
              {economy.canRequestPayout ? "Listo para retirar" : `${payoutProgress}% hacia el retiro mínimo`}
            </span>
          </div>
        </section>
      ) : null}

      {/* Pestañas principales */}
      <div className="mt-7 space-y-5">
        <div className={styles.tabsBar} role="tablist" aria-label="Secciones del estudio">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "all"}
            onClick={() => {
              setTab("all");
              setStatusFilter("all");
            }}
            className={`${styles.tabBtn} ${tab === "all" ? styles.tabBtnActive : ""}`}
          >
            Mis obras
            <span className={styles.tabCount}>{works.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "drafts"}
            onClick={() => {
              setTab("drafts");
              setStatusFilter("all");
            }}
            className={`${styles.tabBtn} ${tab === "drafts" ? styles.tabBtnActive : ""}`}
          >
            Borradores y revisión
            <span className={styles.tabCount}>{draftAndReviewCount}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "earnings"}
            onClick={() => setTab("earnings")}
            className={`${styles.tabBtn} ${tab === "earnings" ? styles.tabBtnActive : ""}`}
          >
            Ingresos y encargos
            {economy && economy.orders.length > 0 ? (
              <span className={styles.tabCount}>{economy.orders.length}</span>
            ) : null}
          </button>
        </div>

        {tab !== "earnings" ? (
          <>
            {/* Buscador + chips de estado */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className={styles.searchShell}>
                <SearchRoundedIcon className="shrink-0 text-[#933a20]" sx={{ fontSize: 18 }} />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por título, compositor o instrumento…"
                  aria-label="Buscar en mis obras"
                  className={styles.searchInput}
                />
                {search ? (
                  <button
                    type="button"
                    aria-label="Borrar búsqueda"
                    onClick={() => setSearch("")}
                    className="grid h-6 w-6 place-items-center rounded-full text-[#7a685e] hover:bg-[#f2e8de]"
                  >
                    <ClearRoundedIcon sx={{ fontSize: 14 }} />
                  </button>
                ) : null}
              </div>

              {tab === "all" ? (
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por estado">
                  {(
                    [
                      ["all", "Todas"],
                      ["published", "Publicadas"],
                      ["draft", "Borradores"],
                      ["review", "En revisión"],
                      ["blocked", "Con ajustes"],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={statusFilter === val}
                      onClick={() => setStatusFilter(val)}
                      className={`${styles.filterChip} ${statusFilter === val ? styles.filterChipActive : ""}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {loading ? (
              <div className="space-y-2.5">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-20 animate-pulse rounded-xl border border-[#e6d9cc] bg-[#fffdf9]"
                  />
                ))}
              </div>
            ) : !visibleWorks.length ? (
              <div className="rounded-2xl border border-[#e6d9cc] bg-[#fffdf9] px-6 py-14 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#f4e2d5] text-[#933a20]">
                  <MusicNoteRoundedIcon />
                </span>
                <h2 className={`${styles.serifHeading} mt-3 text-2xl font-bold text-[#241612]`}>
                  {works.length === 0
                    ? "Aún no tienes obras en tu estudio"
                    : "Ninguna obra coincide con este filtro"}
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-[#6b584d]">
                  {works.length === 0
                    ? "Sube tu primer archivo MusicXML y rellenaremos la ficha automáticamente."
                    : "Prueba otra palabra clave o vuelve a ver todas tus obras."}
                </p>
                {works.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => setMode("wizard")}
                    className={`${styles.primaryBtn} mt-5`}
                  >
                    <AddRoundedIcon sx={{ fontSize: 18 }} />
                    Subir primera partitura
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("all");
                    }}
                    className={`${styles.secondaryBtn} mt-5`}
                  >
                    Limpiar filtros
                  </button>
                )}
              </div>
            ) : (
              <div className={styles.worksList}>
                {visibleWorks.map((work) => {
                  const meta = getWorkSummaryMeta(work);
                  return (
                    <div key={work.id} className={styles.workRow}>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className={`${styles.serifHeading} truncate text-xl font-bold text-[#241612]`}>
                            {work.title}
                          </h3>
                          <span className={statusPillClass(work.status)}>
                            {formatStudioStatus(work.status)}
                          </span>
                          {meta.qualityStatus && meta.qualityStatus !== "valid" ? (
                            <span
                              className={`${styles.pill} ${
                                meta.qualityStatus === "blocked" ? styles.pillBlocked : styles.pillReview
                              }`}
                            >
                              {formatQualityStatus(meta.qualityStatus)}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 truncate text-xs text-[#6f5c52]">
                          {work.composer} · {formatInstrumentEs(work.instrument)} ·{" "}
                          {formatStudioLevel(work.level)}
                          {meta.measureCount > 0
                            ? ` · ${plural(meta.measureCount, "compás", "compases")}`
                            : ""}
                          {meta.partCount > 1 ? ` · ${plural(meta.partCount, "pista", "pistas")}` : ""}
                          {` · ${plural(work.editions.length, "edición", "ediciones")}`}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className={styles.pill}>{formatStudioAccess(work.accessTier)}</span>
                        {work.priceCents ? (
                          <span className={`${styles.pill} ${styles.pillCopper} tabular-nums`}>
                            ${(work.priceCents / 100).toFixed(2)} USD
                          </span>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {meta.hasVersion ? (
                          <Link
                            href={`/workspace/${work.slug}`}
                            className="inline-flex h-9 items-center gap-1 rounded-full border border-[#e3d5c8] bg-[#fffdf9] px-3 text-xs font-semibold text-[#5b473e] transition hover:border-[#933a20] hover:text-[#933a20]"
                          >
                            <MusicNoteRoundedIcon sx={{ fontSize: 15 }} />
                            Estudio
                          </Link>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setSelectedWorkId(work.id)}
                          className="inline-flex h-9 items-center gap-1 rounded-full border border-[#241612] bg-[#241612] px-3.5 text-xs font-bold text-[#fffaf4] transition hover:border-[#933a20] hover:bg-[#933a20]"
                        >
                          Gestionar
                          <ArrowForwardRoundedIcon sx={{ fontSize: 14 }} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          /* Pestaña Ingresos y encargos */
          <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
            <div className="rounded-2xl border border-[#e6d9cc] bg-[#fffdf9] p-6">
              <h2 className={`${styles.serifHeading} text-2xl font-bold text-[#241612]`}>
                Encargos personalizados
              </h2>
              {economy && economy.orders.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {economy.orders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-xl border border-[#e8dbd0] bg-[#fcf9f5] p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <strong className="text-sm text-[#241612]">{order.songTitle}</strong>
                          <p className="mt-0.5 text-[#6f5c52]">
                            {formatInstrumentEs(order.instrument)} ({formatStudioLevel(order.targetLevel)}) ·
                            Pedido por @{order.requester.username}
                          </p>
                        </div>
                        <span className={styles.pill}>{formatOrderStatus(order.status)}</span>
                      </div>
                      <p className="mt-2 leading-5 text-[#5b483f]">{order.notes}</p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#efe5dc] pt-3">
                        <strong className="text-[#933a20]">
                          Tu 80%: ${(order.creatorShareCents / 100).toFixed(2)} USD
                        </strong>
                        <div className="flex gap-2">
                          {order.status === "pending" ? (
                            <>
                              <button
                                type="button"
                                onClick={async () => {
                                  await jsonRequest(`/api/economy/orders/${order.id}/status`, {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ status: "accepted" }),
                                  });
                                  await load();
                                }}
                                className="rounded-full bg-[#933a20] px-3 py-1 font-bold text-white"
                              >
                                Aceptar
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await jsonRequest(`/api/economy/orders/${order.id}/status`, {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ status: "declined" }),
                                  });
                                  await load();
                                }}
                                className="rounded-full border border-[#dfd0c2] px-3 py-1 font-bold text-[#6f5c52]"
                              >
                                Declinar
                              </button>
                            </>
                          ) : order.status === "accepted" ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await jsonRequest(`/api/economy/orders/${order.id}/status`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ status: "completed" }),
                                });
                                await load();
                              }}
                              className="rounded-full bg-[#2b6536] px-3 py-1 font-bold text-white"
                            >
                              Marcar entregado
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm leading-6 text-[#6b584d]">
                  Aún no tienes encargos recibidos. Cuando otros músicos soliciten arreglos desde tu
                  perfil público, aparecerán aquí.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[#e6d9cc] bg-[#fffdf9] p-6">
              <h2 className={`${styles.serifHeading} text-2xl font-bold text-[#241612]`}>
                Cómo funcionan tus ingresos
              </h2>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-[#5f4d44]">
                <li>
                  <strong className="text-[#241612]">Ventas sueltas:</strong> recibes el 70% neto de
                  cada edición que compran los músicos.
                </li>
                <li>
                  <strong className="text-[#241612]">Fondo de membresías:</strong> una bolsa mensual
                  se reparte según el tiempo de estudio en tus obras.
                </li>
                <li>
                  <strong className="text-[#241612]">Encargos a medida:</strong> conservas el 80% de
                  cada arreglo solicitado desde tu perfil.
                </li>
                <li>
                  <strong className="text-[#241612]">Retiros:</strong> disponibles al alcanzar el
                  mínimo acumulado de ${(minPayoutCents / 100).toFixed(0)} USD.
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {selectedWork ? (
        <WorkManageDrawer
          work={selectedWork}
          isAdmin={isAdmin}
          actionId={actionId}
          onClose={() => setSelectedWorkId(null)}
          onTransition={transition}
          onReload={load}
        />
      ) : null}
    </div>
  );
}
