"use client";

import AccountTreeRoundedIcon from "@mui/icons-material/AccountTreeRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import LaunchRoundedIcon from "@mui/icons-material/LaunchRounded";
import MusicNoteRoundedIcon from "@mui/icons-material/MusicNoteRounded";
import PublishOutlinedIcon from "@mui/icons-material/PublishOutlined";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import RestartAltRoundedIcon from "@mui/icons-material/RestartAltRounded";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import type {
  StudioAsset,
  StudioEdition,
  StudioPart,
  StudioQualityReport,
  StudioVersion,
  StudioWork,
} from "../types";

type SessionUser = { roles: string[]; displayName: string };
type ApiError = { error?: string; message?: string | string[] };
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

const fieldClass = "mt-2 h-11 w-full rounded-md border border-[#d8c8bc] bg-white px-3 text-sm outline-none transition focus:border-[#8d3f21] focus:ring-2 focus:ring-[#8d3f21]/10";
const statusStyles: Record<string, string> = {
  draft: "border-[#d8c8bc] bg-[#f5eee8] text-[#6e5143]",
  review: "border-[#d7aa69] bg-[#fff5df] text-[#815b1d]",
  published: "border-[#78a882] bg-[#edf8ef] text-[#2f6a3a]",
  blocked: "border-[#cb8078] bg-[#fff0ef] text-[#8a3028]",
};
const qualityStyles: Record<StudioQualityReport["status"], string> = {
  valid: "border-[#78a882] bg-[#edf8ef] text-[#2f6a3a]",
  warning: "border-[#d7aa69] bg-[#fff5df] text-[#815b1d]",
  blocked: "border-[#cb8078] bg-[#fff0ef] text-[#8a3028]",
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function errorMessage(payload: ApiError) {
  if (Array.isArray(payload.message)) return payload.message.join(" ");
  return payload.message || payload.error || "No se pudo completar la operacion.";
}

async function jsonRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store" });
  const payload = (await response.json()) as T & ApiError;
  if (!response.ok) throw new Error(errorMessage(payload));
  return payload;
}

function VersionUpload({
  editionId,
  disabled,
  onUploaded,
}: {
  editionId: string;
  disabled: boolean;
  onUploaded: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/studio/editions/" + editionId + "/versions", {
        method: "POST",
        body: new FormData(event.currentTarget),
      });
      const payload = (await response.json()) as { version?: StudioVersion } & ApiError;
      if (!response.ok) throw new Error(errorMessage(payload));
      event.currentTarget.reset();
      const score = payload.version?.validationReport.score;
      const quality = payload.version?.validationReport.quality;
      const detected = score?.partCount
        ? score.partCount + " partes y " + (score.measures ?? 0) + " compases detectados."
        : "Version validada y preview generado.";
      if (quality?.status === "blocked") {
        setMessage("Version bloqueada: " + quality.summary.errors + " errores. " + detected);
      } else if (quality?.status === "warning") {
        setMessage("Version recibida con " + quality.summary.warnings + " advertencias. " + detected);
      } else {
        setMessage(detected);
      }
      await onUploaded();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo subir la version.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={upload} className="mt-4 border-t border-[#e3d6cd] pt-4">
      <div className="grid gap-3 md:grid-cols-4">
        <label className="text-xs font-bold text-[#4e3b33]">
          MusicXML obligatorio
          <input name="score" type="file" accept=".musicxml,.xml" required disabled={disabled || busy} className="mt-2 block w-full text-xs file:mr-2 file:rounded-md file:border-0 file:bg-[#8d3f21] file:px-3 file:py-2 file:font-bold file:text-white" />
        </label>
        <label className="text-xs font-bold text-[#4e3b33]">MIDI opcional<input name="midi" type="file" accept=".mid,.midi" disabled={disabled || busy} className="mt-2 block w-full text-xs" /></label>
        <label className="text-xs font-bold text-[#4e3b33]">PDF de referencia<input name="pdf" type="file" accept=".pdf" disabled={disabled || busy} className="mt-2 block w-full text-xs" /></label>
        <label className="text-xs font-bold text-[#4e3b33]">Audio opcional<input name="audio" type="file" accept=".mp3,.wav,.flac,.ogg,.m4a" disabled={disabled || busy} className="mt-2 block w-full text-xs" /></label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={disabled || busy} className="inline-flex items-center gap-2 rounded-md bg-[#8d3f21] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
          <CloudUploadOutlinedIcon fontSize="small" /> {busy ? "Analizando..." : "Subir nueva version"}
        </button>
        {message ? <span className="text-xs font-semibold text-[#725a4e]">{message}</span> : null}
      </div>
    </form>
  );
}

function CreateEdition({
  work,
  disabled,
  onCreated,
}: {
  work: StudioWork;
  disabled: boolean;
  onCreated: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      await jsonRequest("/api/studio/works/" + work.id + "/editions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: data.get("title"),
          instrument: data.get("instrument"),
          accessTier: data.get("accessTier"),
          sourceEditionId: data.get("sourceEditionId") || undefined,
        }),
      });
      form.reset();
      setMessage("Edicion creada como borrador editorial.");
      await onCreated();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo crear la edicion.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="mt-5 border-t border-[#e3d6cd] pt-4">
      <summary className="inline-flex cursor-pointer list-none items-center gap-2 text-sm font-bold text-[#8d3f21]">
        <AccountTreeRoundedIcon fontSize="small" /> Nueva edicion o arreglo
      </summary>
      <form onSubmit={create} className="mt-4 grid gap-3 md:grid-cols-[1.2fr_1fr_1fr_0.7fr_auto] md:items-end">
        <label className="text-xs font-bold">Nombre editorial<input name="title" required minLength={2} placeholder="Arreglo para violin" className={fieldClass} /></label>
        <label className="text-xs font-bold">Instrumento o ensamble<input name="instrument" required minLength={2} placeholder="Violin y piano" className={fieldClass} /></label>
        <label className="text-xs font-bold">
          Basada en
          <select name="sourceEditionId" className={fieldClass} defaultValue="">
            <option value="">Edicion independiente</option>
            {work.editions.map((edition) => <option key={edition.id} value={edition.id}>{edition.title}</option>)}
          </select>
        </label>
        <label className="text-xs font-bold">Acceso<select name="accessTier" className={fieldClass} defaultValue="premium"><option value="free">Gratis</option><option value="premium">Premium</option><option value="mixed">Mixto</option></select></label>
        <button type="submit" disabled={disabled || busy} className="h-11 rounded-md bg-[#201816] px-4 text-sm font-bold text-white disabled:opacity-50">
          {busy ? "Creando..." : "Crear edicion"}
        </button>
      </form>
      {message ? <p className="mt-3 text-xs font-semibold text-[#725a4e]">{message}</p> : null}
      {disabled ? <p className="mt-3 text-xs text-[#8a6250]">La estructura editorial se modifica mientras la obra esta en borrador.</p> : null}
    </details>
  );
}

function PartInventory({ parts }: { parts: StudioPart[] }) {
  if (!parts.length) {
    return <p className="py-4 text-xs text-[#75645c]">Las pistas apareceran al validar el primer MusicXML.</p>;
  }

  return (
    <div className="mt-4 overflow-hidden rounded-md border border-[#e3d6cd]">
      <div className="grid grid-cols-[1fr_auto] bg-[#f7f2ed] px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#755447]">
        <span>{parts.length} pistas detectadas</span>
        <span>{Math.max(...parts.map((part) => part.measureCount))} compases</span>
      </div>
      {parts.map((part) => (
        <div key={part.id} className="grid gap-2 border-t border-[#eadfd7] px-3 py-3 text-xs sm:grid-cols-[1.2fr_1fr_auto_auto] sm:items-center">
          <span>
            <strong className="block text-[#30231f]">{part.name}</strong>
            <span className="text-[#75645c]">{part.sourceId || part.code}</span>
          </span>
          <span className="text-[#5e4940]">{part.instrument}</span>
          <span className="text-[#75645c]">{part.staffCount} {part.staffCount === 1 ? "pentagrama" : "pentagramas"} · MIDI {part.midiProgram ?? "n/d"}</span>
          <span className="font-bold text-[#8d3f21]">{part.supportsTablature ? "Tab disponible" : "Partitura"}</span>
        </div>
      ))}
    </div>
  );
}

function QualityReport({ report }: { report?: StudioQualityReport }) {
  if (!report) return null;

  const visibleIssues = report.issues
    .filter((issue) => issue.severity !== "info")
    .slice(0, 8);
  const hiddenIssues = report.summary.errors + report.summary.warnings - visibleIssues.length;

  return (
    <section className="mt-4 border-t border-[#e3d6cd] pt-4" aria-label="Control de calidad musical">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h5 className="text-sm font-bold text-[#30231f]">Control de calidad musical</h5>
          <p className="mt-1 text-xs text-[#75645c]">
            {report.metrics.parts} pistas · {report.metrics.measures} compases · {report.metrics.notes} notas analizadas
          </p>
        </div>
        <span className={"rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] " + qualityStyles[report.status]}>
          {report.status === "valid" ? "Aprobada" : report.status === "warning" ? "Requiere revision" : "Bloqueada"}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs font-semibold text-[#68574f]">
        <span>{report.summary.errors} errores</span>
        <span>{report.summary.warnings} advertencias</span>
        <span>{report.summary.infos} observaciones</span>
      </div>

      {visibleIssues.length ? (
        <div className="mt-3 divide-y divide-[#eadfd7] border-y border-[#eadfd7]">
          {visibleIssues.map((issue, index) => (
            <div key={issue.code + "-" + (issue.partId ?? "score") + "-" + (issue.measure ?? 0) + "-" + index} className="grid gap-1 py-3 text-xs sm:grid-cols-[90px_1fr]">
              <span className={issue.severity === "error" ? "font-bold text-[#9a332b]" : "font-bold text-[#815b1d]"}>
                {issue.severity === "error" ? "Error" : "Advertencia"}
              </span>
              <span>
                <strong className="text-[#30231f]">{issue.partName || "Partitura"}{issue.measure ? " · compas " + issue.measure : ""}</strong>
                <span className="mt-0.5 block text-[#68574f]">{issue.message}</span>
                <code className="mt-1 block text-[10px] text-[#8a7469]">{issue.code}</code>
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-xs font-semibold text-[#2f6a3a]">No se detectaron errores ni advertencias editoriales.</p>
      )}
      {hiddenIssues > 0 || report.summary.truncatedIssues > 0 ? (
        <p className="mt-2 text-xs text-[#75645c]">
          {hiddenIssues + report.summary.truncatedIssues} incidencias adicionales conservadas en el informe tecnico.
        </p>
      ) : null}
    </section>
  );
}

function AssetRow({ asset }: { asset: StudioAsset }) {
  const [busy, setBusy] = useState(false);

  async function openAsset() {
    setBusy(true);
    try {
      const disposition = asset.downloadable ? "attachment" : "inline";
      const payload = await jsonRequest<{ url: string }>("/api/studio/assets/" + asset.id + "/access-url?disposition=" + disposition);
      window.location.assign(payload.url);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-2 border-t border-[#eadfd7] py-3 text-xs sm:grid-cols-[1fr_auto_auto_auto] sm:items-center">
      <span className="min-w-0">
        <strong className="block truncate text-[#30231f]">{asset.originalName}</strong>
        <span className="text-[#75645c]">{asset.kind} · {asset.code}</span>
      </span>
      <span className="font-mono text-[11px] text-[#75645c]">{asset.checksum.slice(0, 12)}</span>
      <span className="text-[#75645c]">{formatBytes(asset.sizeBytes)}</span>
      <button type="button" onClick={openAsset} disabled={busy} className="inline-flex items-center justify-center gap-1 rounded-md border border-[#d8c8bc] px-3 py-2 font-bold text-[#8d3f21] disabled:opacity-50">
        <LaunchRoundedIcon sx={{ fontSize: 15 }} /> {asset.downloadable ? "Descargar" : "Abrir"}
      </button>
    </div>
  );
}

function EditionPanel({
  edition,
  work,
  canUpload,
  onUploaded,
}: {
  edition: StudioEdition;
  work: StudioWork;
  canUpload: boolean;
  onUploaded: () => Promise<void>;
}) {
  const latest = edition.versions[0];
  const source = work.editions.find((item) => item.id === edition.sourceEditionId);

  return (
    <section className="mt-5 border-t border-[#d8c8bc] pt-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-serif text-xl font-bold">{edition.title}</h4>
            <span className={"rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase " + statusStyles[edition.status]}>{edition.status}</span>
            {edition.sourceEditionId ? <span className="rounded-full border border-[#d9bcae] bg-[#fff7f2] px-2 py-0.5 text-[10px] font-bold uppercase text-[#8d3f21]">Arreglo derivado</span> : null}
          </div>
          <p className="mt-1 text-xs text-[#68574f]">
            {edition.instrument} · {edition.accessTier}
            {source ? " · basada en " + source.title : ""}
          </p>
        </div>
        <span className={latest?.validationReport.quality ? "rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase " + qualityStyles[latest.validationReport.quality.status] : "text-xs font-bold text-[#68574f]"}>
          {latest ? "Version " + latest.version + " · " + latest.validationStatus : "Sin archivos"}
        </span>
      </div>

      <PartInventory parts={edition.parts} />
      <QualityReport report={latest?.validationReport.quality} />
      <VersionUpload editionId={edition.id} disabled={!canUpload} onUploaded={onUploaded} />
      {latest?.assets.length ? <div className="mt-3">{latest.assets.map((asset) => <AssetRow key={asset.id} asset={asset} />)}</div> : null}
    </section>
  );
}

export default function CreatorStudio() {
  const [works, setWorks] = useState<StudioWork[]>([]);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [economy, setEconomy] = useState<CreatorEconomySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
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
      setError(caught instanceof Error ? caught.message : "No se pudo cargar Creator Studio.");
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
          setError(caught instanceof Error ? caught.message : "No se pudo cargar Creator Studio.");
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

  async function createWork(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setError("");
    setNotice("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const tags = String(form.get("tags") || "").split(",").map((tag) => tag.trim()).filter(Boolean);
    const tempo = String(form.get("tempo") || "").trim();
    const rawPriceUsd = String(form.get("priceUsd") || "").trim();
    const priceCents = rawPriceUsd ? Math.round(Number(rawPriceUsd) * 100) : undefined;
    const youtubeUrl = String(form.get("youtubeUrl") || "").trim();

    try {
      await jsonRequest("/api/studio/works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.get("title"),
          summary: form.get("summary"),
          composer: form.get("composer"),
          arranger: form.get("arranger") || undefined,
          instrument: form.get("instrument"),
          level: form.get("level"),
          tempo: tempo ? Number(tempo) : undefined,
          musicalKey: form.get("musicalKey") || undefined,
          timeSignature: form.get("timeSignature") || undefined,
          accessTier: form.get("accessTier"),
          priceCents: priceCents && priceCents > 0 ? priceCents : undefined,
          youtubeUrl: youtubeUrl || undefined,
          licenseCode: form.get("licenseCode"),
          tags,
        }),
      });
      formElement.reset();
      setNotice("Borrador creado. Ya puedes adjuntar su primera version.");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo crear la obra.");
    } finally {
      setCreating(false);
    }
  }

  async function transition(work: StudioWork, action: "submit" | "publish" | "reopen") {
    setActionId(work.id + action);
    setError("");
    setNotice("");
    try {
      await jsonRequest("/api/studio/works/" + work.id + "/" + action, {
        method: action === "publish" ? "PATCH" : "POST",
      });
      setNotice(
        action === "publish"
          ? "Obra publicada en el catálogo."
          : action === "reopen"
            ? "Obra reabierta como borrador editorial. Ya puedes subir nuevas versiones o crear ediciones."
            : "Obra enviada a revisión.",
      );
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo cambiar el estado.");
    } finally {
      setActionId("");
    }
  }

  const isAdmin = user?.roles.includes("admin") ?? false;

  return (
    <div className="mx-auto max-w-[1450px]">
      <header className="flex flex-col gap-3 border-b border-[#d8c8bc] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8d3f21]">Contenido privado</p>
          <h1 className="mt-2 font-serif text-4xl font-bold">Creator Studio</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#68574f]">Cada obra puede contener varias ediciones. El sistema analiza las pistas del MusicXML, genera el preview y conserva la procedencia de cada arreglo.</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <Link href="/laboratorio-partituras" className="rounded-md border border-[#c89278] bg-[#fff9f4] px-3 py-2 text-[#8d3f21] hover:bg-[#f7ece4]">Compartir creación</Link>
          <span className="rounded-md border border-[#d8c8bc] bg-white px-3 py-2">Max. 25 MB por archivo</span>
          <span className="rounded-md border border-[#d8c8bc] bg-white px-3 py-2">Privado hasta publicar</span>
        </div>
      </header>

      {error ? <div className="mt-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
      {notice ? <div className="mt-5 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</div> : null}

      {economy ? (
        <section className="mt-6 rounded-lg border border-[#d8c8bc] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#8d3f21]">Monetización del creador</p>
              <h2 className="mt-1 font-serif text-2xl font-bold">Tus ingresos, seguidores y encargos</h2>
            </div>
            <span className="rounded-full bg-[#f7ece4] px-3 py-1 text-xs font-bold text-[#8d3f21]">
              Reparto ventas directas: {Math.round(economy.revenueShareBps / 100)}% creador / {100 - Math.round(economy.revenueShareBps / 100)}% plataforma
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-md border border-[#eadfd7] bg-[#fffaf6] p-4">
              <span className="text-xs text-[#68574f]">Seguidores del canal</span>
              <strong className="mt-1 block text-2xl font-bold">{economy.followersCount}</strong>
            </div>
            <div className="rounded-md border border-[#eadfd7] bg-[#fffaf6] p-4">
              <span className="text-xs text-[#68574f]">Ventas sueltas (tu 70% neto)</span>
              <strong className="mt-1 block text-2xl font-bold">
                ${(economy.earnings.directNetCents / 100).toFixed(2)} USD
              </strong>
              <span className="text-[11px] text-[#7a6860]">{economy.earnings.directSalesCount} obras vendidas</span>
            </div>
            <div className="rounded-md border border-[#eadfd7] bg-[#fffaf6] p-4">
              <span className="text-xs text-[#68574f]">Pool de Membresías ({economy.earnings.poolSharePercent}%)</span>
              <strong className="mt-1 block text-2xl font-bold">
                ${(economy.earnings.estimatedPoolShareCents / 100).toFixed(2)} USD
              </strong>
              <span className="text-[11px] text-[#7a6860]">Bolsa mensual por uso de miembros</span>
            </div>
            <div className="rounded-md border border-[#eadfd7] bg-[#fffaf6] p-4">
              <span className="text-xs text-[#68574f]">Saldo acumulado (retiro mín. ${(economy.minPayoutCents / 100).toFixed(0)})</span>
              <strong className="mt-1 block text-2xl font-bold text-[#8d3f21]">
                ${(economy.earnings.availableBalanceCents / 100).toFixed(2)} USD
              </strong>
              <span className="text-[11px] font-semibold text-[#68574f]">
                {economy.canRequestPayout ? "Elegible para retiro" : "Acumulando hacia el mínimo"}
              </span>
            </div>
          </div>

          {economy.orders.length > 0 ? (
            <div className="mt-5 border-t border-[#eadfd7] pt-4">
              <h3 className="text-sm font-bold text-[#201816]">Encargos personalizados recibidos ({economy.orders.length})</h3>
              <div className="mt-3 space-y-2">
                {economy.orders.map((order) => (
                  <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#e3d6cd] bg-[#fffdfb] p-3 text-xs">
                    <div className="min-w-0 flex-1">
                      <strong className="text-[#201816]">{order.songTitle}</strong>
                      <span className="ml-2 text-[#68574f]">
                        · {order.instrument} ({order.targetLevel}) · Pedido por @{order.requester.username}
                      </span>
                      <p className="mt-1 text-[#5f514c]">{order.notes}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#8d3f21]">
                        Tu 80%: ${(order.creatorShareCents / 100).toFixed(2)} USD
                      </span>
                      <span className="rounded-full border border-[#d8c8bc] px-2.5 py-0.5 text-[10px] font-bold uppercase">
                        {order.status}
                      </span>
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
                            className="rounded bg-[#8d3f21] px-2.5 py-1 font-bold text-white"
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
                            className="rounded border border-[#d8c8bc] px-2.5 py-1 font-bold text-[#68574f]"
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
                          className="rounded bg-[#2f6a3a] px-2.5 py-1 font-bold text-white"
                        >
                          Marcar entregado
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="mt-6 border-b border-[#d8c8bc] pb-7">
        <div className="mb-4 flex items-center gap-2"><AddRoundedIcon className="text-[#8d3f21]" /><h2 className="font-serif text-2xl font-bold">Nueva obra</h2></div>
        <form onSubmit={createWork} className="grid gap-x-4 gap-y-3 md:grid-cols-4">
          <label className="text-xs font-bold">Titulo<input name="title" required minLength={2} maxLength={140} className={fieldClass} /></label>
          <label className="text-xs font-bold">Compositor<input name="composer" required minLength={2} className={fieldClass} /></label>
          <label className="text-xs font-bold">Arreglista<input name="arranger" className={fieldClass} /></label>
          <label className="text-xs font-bold">Instrumento<input name="instrument" required minLength={2} className={fieldClass} /></label>
          <label className="text-xs font-bold md:col-span-2">Descripcion<textarea name="summary" required minLength={10} maxLength={2000} className={fieldClass + " min-h-24 py-3"} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-bold">Dificultad<select name="level" className={fieldClass} defaultValue="beginner"><option value="beginner">Inicial / Principiante</option><option value="intermediate">Intermedio</option><option value="advanced">Avanzado</option><option value="virtuoso">Virtuoso</option></select></label>
            <label className="text-xs font-bold">Monetización<select name="accessTier" className={fieldClass} defaultValue="premium"><option value="free">Gratis (ganar seguidores)</option><option value="premium">Membresía + Venta suelta</option><option value="single_sale">Venta suelta exclusiva</option><option value="mixed">Mixto</option></select></label>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="text-xs font-bold">Tempo<input name="tempo" type="number" min={20} max={400} className={fieldClass} /></label>
            <label className="text-xs font-bold">Tonalidad<input name="musicalKey" placeholder="Am" className={fieldClass} /></label>
            <label className="text-xs font-bold">Compas<input name="timeSignature" placeholder="4/4" pattern="[0-9]{1,2}/[0-9]{1,2}" className={fieldClass} /></label>
          </div>
          <label className="text-xs font-bold">Precio suelto opcional (USD)<input name="priceUsd" type="number" min={0} max={500} step="0.01" placeholder="Ej. 4.99 (recibes 70%)" className={fieldClass} /></label>
          <label className="text-xs font-bold">Video YouTube opcional ($0 servidor)<input name="youtubeUrl" placeholder="https://youtu.be/..." className={fieldClass} /></label>
          <label className="text-xs font-bold">Etiquetas separadas por coma<input name="tags" placeholder="guitarra, facil, acustico" className={fieldClass} /></label>
          <label className="text-xs font-bold">Licencia<select name="licenseCode" className={fieldClass} defaultValue="platform-standard"><option value="platform-standard">Estandar Contemporaneo</option><option value="all-rights-reserved">Todos los derechos reservados</option></select></label>
          <button type="submit" disabled={creating} className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#201816] px-4 text-sm font-bold text-white disabled:opacity-50"><AddRoundedIcon fontSize="small" /> {creating ? "Creando..." : "Crear borrador"}</button>
        </form>
      </section>

      <section className="mt-7">
        <div className="mb-4 flex items-center justify-between"><h2 className="font-serif text-2xl font-bold">Obras y ediciones</h2><span className="text-sm font-semibold text-[#68574f]">{works.length} obras</span></div>
        {loading ? <p className="py-8 text-sm text-[#68574f]">Cargando catalogo privado...</p> : null}
        {!loading && !works.length ? <p className="border-y border-[#d8c8bc] py-8 text-sm text-[#68574f]">Aun no hay borradores.</p> : null}

        <div className="grid gap-4">
          {works.map((work) => {
            const hasVersion = work.editions.some((edition) => edition.versions.length > 0);
            const hasPublishableVersion = work.editions.some((edition) =>
              edition.versions.some((version) => version.validationStatus === "valid" || version.validationStatus === "warning"),
            );
            const canUpload = work.status === "draft" || work.status === "review";
            return (
              <article key={work.id} className="rounded-lg border border-[#d8c8bc] bg-white p-5 shadow-sm">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-2xl font-bold">{work.title}</h3>
                      <span className={"rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] " + statusStyles[work.status]}>{work.status}</span>
                      <span className="rounded-full border border-[#d8c8bc] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#68574f]">{work.accessTier}</span>
                      {work.priceCents ? (
                        <span className="rounded-full bg-[#f7ece4] px-2.5 py-1 text-[10px] font-bold text-[#8d3f21]">
                          ${(work.priceCents / 100).toFixed(2)} USD
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 text-sm text-[#68574f]">{work.composer} · {work.instrument} · {work.level} · {work.editions.length} ediciones</p>
                    <p className="mt-2 max-w-3xl text-sm leading-6 text-[#68574f]">{work.summary}</p>
                    {work.reviewNote ? <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{work.reviewNote}</p> : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {hasVersion ? <Link href={"/workspace/" + work.slug} className="inline-flex items-center gap-2 rounded-md border border-[#d8c8bc] px-3 py-2 text-sm font-bold text-[#8d3f21]"><MusicNoteRoundedIcon fontSize="small" /> Abrir reproductor</Link> : null}
                    {(work.status === "blocked" || work.status === "published") ? (
                      <button
                        type="button"
                        onClick={() => transition(work, "reopen")}
                        disabled={actionId === work.id + "reopen"}
                        className="inline-flex items-center gap-2 rounded-md border border-[#c89278] bg-[#fff8f3] px-3 py-2 text-sm font-bold text-[#8d3f21] transition hover:bg-[#f7ece4] disabled:opacity-50"
                      >
                        <RestartAltRoundedIcon fontSize="small" />
                        {work.status === "blocked" ? "Reabrir para corregir" : "Nueva revisión en borrador"}
                      </button>
                    ) : null}
                    {work.status === "draft" && hasVersion ? <button type="button" onClick={() => transition(work, "submit")} disabled={!hasPublishableVersion || actionId === work.id + "submit"} title={hasPublishableVersion ? undefined : "Corrige los errores bloqueantes y sube una nueva version"} className="inline-flex items-center gap-2 rounded-md bg-[#8d3f21] px-3 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"><RateReviewOutlinedIcon fontSize="small" /> Enviar a revision</button> : null}
                    {work.status === "review" && isAdmin ? <button type="button" onClick={() => transition(work, "publish")} disabled={actionId === work.id + "publish"} className="inline-flex items-center gap-2 rounded-md bg-[#2f6a3a] px-3 py-2 text-sm font-bold text-white disabled:opacity-50"><PublishOutlinedIcon fontSize="small" /> Publicar</button> : null}
                  </div>
                </div>

                <CreateEdition work={work} disabled={work.status !== "draft"} onCreated={load} />
                {work.editions.map((edition) => (
                  <EditionPanel key={edition.id} edition={edition} work={work} canUpload={canUpload} onUploaded={load} />
                ))}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
