"use client";

import AccountTreeRoundedIcon from "@mui/icons-material/AccountTreeRounded";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import LaunchRoundedIcon from "@mui/icons-material/LaunchRounded";
import MusicNoteRoundedIcon from "@mui/icons-material/MusicNoteRounded";
import PublishOutlinedIcon from "@mui/icons-material/PublishOutlined";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import RestartAltRoundedIcon from "@mui/icons-material/RestartAltRounded";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
  formatAssetKind,
  formatBytes,
  formatInstrumentEs,
  formatQualityStatus,
  formatStudioAccess,
  formatStudioLevel,
  formatStudioStatus,
  humanizeQualityIssue,
  plural,
  stripHarmlessMusicXmlDoctype,
} from "../musicXmlClientParser";
import type { StudioAsset, StudioEdition, StudioQualityReport, StudioVersion, StudioWork } from "../types";
import styles from "./studio.module.css";

type ApiError = { error?: string; message?: string | string[] };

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

function VersionUploadForm({
  editionId,
  hasExistingVersion,
  disabled,
  onUploaded,
}: {
  editionId: string;
  hasExistingVersion: boolean;
  disabled: boolean;
  onUploaded: () => Promise<void>;
}) {
  const [open, setOpen] = useState(!hasExistingVersion);
  const [busy, setBusy] = useState(false);
  const [scoreFile, setScoreFile] = useState<File | null>(null);
  const [midiFile, setMidiFile] = useState<File | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [isErr, setIsErr] = useState(false);

  const scoreRef = useRef<HTMLInputElement>(null);
  const midiRef = useRef<HTMLInputElement>(null);
  const pdfRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLInputElement>(null);

  if (disabled) return null;

  if (!open) {
    return (
      <div className="mt-4 pt-3 border-t border-[#efe5dc]">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#933a20] hover:underline"
        >
          <CloudUploadOutlinedIcon sx={{ fontSize: 16 }} />
          Subir nueva versión de esta edición
        </button>
      </div>
    );
  }

  async function submitUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!scoreFile) {
      setIsErr(true);
      setMessage("Selecciona primero un archivo MusicXML.");
      return;
    }
    setBusy(true);
    setMessage("");
    setIsErr(false);
    try {
      const cleaned = await stripHarmlessMusicXmlDoctype(scoreFile);
      const fd = new FormData();
      fd.set("score", cleaned);
      if (midiFile) fd.set("midi", midiFile);
      if (pdfFile) fd.set("pdf", pdfFile);
      if (audioFile) fd.set("audio", audioFile);

      const response = await fetch(`/api/studio/editions/${editionId}/versions`, {
        method: "POST",
        body: fd,
      });
      const payload = (await response.json().catch(() => ({}))) as {
        version?: StudioVersion;
      } & ApiError;
      if (!response.ok) throw new Error(errorMessage(payload));

      const score = payload.version?.validationReport.score;
      const quality = payload.version?.validationReport.quality;
      const detail = score?.partCount
        ? `${plural(score.partCount, "pista", "pistas")} y ${plural(score.measures ?? 0, "compás", "compases")} detectados.`
        : "Versión analizada y lista.";

      setScoreFile(null);
      setMidiFile(null);
      setPdfFile(null);
      setAudioFile(null);
      setMessage(
        quality?.status === "blocked"
          ? `Versión guardada con ${plural(quality.summary.errors, "error", "errores")}. ${detail}`
          : detail,
      );
      setOpen(false);
      await onUploaded();
    } catch (caught) {
      setIsErr(true);
      setMessage(caught instanceof Error ? caught.message : "No se pudo subir la versión.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submitUpload} className="mt-4 rounded-xl border border-[#eadcd0] bg-[#faf5ee] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#2c1b15]">Nueva versión de la edición</span>
        {hasExistingVersion ? (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-xs font-semibold text-[#756258] hover:text-[#241612]"
          >
            Cancelar
          </button>
        ) : null}
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={() => scoreRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") scoreRef.current?.click();
        }}
        className={`${styles.compactDropzone} mt-3`}
      >
        <span className="text-xs font-bold text-[#933a20]">
          {scoreFile ? `${scoreFile.name} (${formatBytes(scoreFile.size)})` : "Elegir partitura MusicXML (.musicxml / .xml)"}
        </span>
        <span className="text-[11px] text-[#7c6a60]">Obligatorio · máx. 25 MB</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => midiRef.current?.click()}
          className="rounded-full border border-[#dfd0c2] bg-[#fffdf9] px-3 py-1 text-[11px] font-semibold text-[#5a463c] hover:border-[#933a20]"
        >
          {midiFile ? `MIDI: ${midiFile.name}` : "+ MIDI opcional"}
        </button>
        <button
          type="button"
          onClick={() => pdfRef.current?.click()}
          className="rounded-full border border-[#dfd0c2] bg-[#fffdf9] px-3 py-1 text-[11px] font-semibold text-[#5a463c] hover:border-[#933a20]"
        >
          {pdfFile ? `PDF: ${pdfFile.name}` : "+ PDF opcional"}
        </button>
        <button
          type="button"
          onClick={() => audioRef.current?.click()}
          className="rounded-full border border-[#dfd0c2] bg-[#fffdf9] px-3 py-1 text-[11px] font-semibold text-[#5a463c] hover:border-[#933a20]"
        >
          {audioFile ? `Audio: ${audioFile.name}` : "+ Audio opcional"}
        </button>
      </div>

      <input
        ref={scoreRef}
        type="file"
        accept=".musicxml,.xml"
        className="sr-only"
        onChange={(e) => {
          setScoreFile(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
      <input
        ref={midiRef}
        type="file"
        accept=".mid,.midi"
        className="sr-only"
        onChange={(e) => {
          setMidiFile(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
      <input
        ref={pdfRef}
        type="file"
        accept=".pdf"
        className="sr-only"
        onChange={(e) => {
          setPdfFile(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
      <input
        ref={audioRef}
        type="file"
        accept=".mp3,.wav,.flac,.ogg,.m4a"
        className="sr-only"
        onChange={(e) => {
          setAudioFile(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || !scoreFile} className={styles.primaryBtn}>
          <CloudUploadOutlinedIcon sx={{ fontSize: 18 }} />
          {busy ? "Analizando…" : "Subir versión"}
        </button>
        {message ? (
          <span className={`text-xs font-medium ${isErr ? "text-[#8a3023]" : "text-[#2b6536]"}`}>
            {message}
          </span>
        ) : null}
      </div>
    </form>
  );
}

function HumanQualityBlock({ report }: { report?: StudioQualityReport }) {
  if (!report) return null;
  const issues = report.issues.filter((i) => i.severity !== "info").slice(0, 6);

  return (
    <div className="mt-4 space-y-2.5">
      <div
        className={
          report.status === "valid" ? styles.qualityStripOk : styles.qualityStripWarn
        }
      >
        {report.status === "valid" ? (
          <CheckCircleOutlineRoundedIcon sx={{ fontSize: 17 }} />
        ) : (
          <WarningAmberRoundedIcon sx={{ fontSize: 17 }} />
        )}
        <span>
          Control musical: <strong>{formatQualityStatus(report.status)}</strong> ·{" "}
          {plural(report.metrics.parts, "pista", "pistas")} ·{" "}
          {plural(report.metrics.measures, "compás", "compases")} ·{" "}
          {report.metrics.notes} notas analizadas
        </span>
      </div>

      {issues.length > 0 ? (
        <ul className="space-y-1.5 rounded-lg border border-[#efe5dc] bg-[#fcfaf7] px-3.5 py-2.5 text-xs text-[#544239]">
          {issues.map((issue, idx) => (
            <li key={`${issue.code}-${idx}`} className="leading-5">
              <strong className={issue.severity === "error" ? "text-[#8d3027]" : "text-[#825816]"}>
                {issue.partName ? formatInstrumentEs(issue.partName) : "Partitura"}
                {issue.measure ? ` · compás ${issue.measure}` : ""}:
              </strong>{" "}
              {humanizeQualityIssue(issue)}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function AssetItem({ asset }: { asset: StudioAsset }) {
  const [busy, setBusy] = useState(false);

  async function open() {
    setBusy(true);
    try {
      const disposition = asset.downloadable ? "attachment" : "inline";
      const payload = await jsonRequest<{ url: string }>(
        `/api/studio/assets/${asset.id}/access-url?disposition=${disposition}`,
      );
      window.location.assign(payload.url);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-[#ebe0d6] bg-[#fcf9f5] px-3.5 py-2.5 text-xs">
      <div className="min-w-0">
        <strong className="block truncate text-[#241612]">{asset.originalName}</strong>
        <span className="text-[#726056]">
          {formatAssetKind(asset.kind)} · {formatBytes(asset.sizeBytes)}
        </span>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => void open()}
        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#dfd0c2] bg-[#fffdf9] px-3 py-1.5 font-bold text-[#933a20] transition hover:border-[#933a20] disabled:opacity-50"
      >
        <LaunchRoundedIcon sx={{ fontSize: 13 }} />
        {asset.downloadable ? "Descargar" : "Abrir"}
      </button>
    </div>
  );
}

function EditionCard({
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
  const source = work.editions.find((e) => e.id === edition.sourceEditionId);
  const allAssets = latest?.assets ?? [];
  const primaryAssets = allAssets.filter((a) => !a.isPreview && a.code !== "score-preview");
  const systemAssets = allAssets.filter((a) => a.isPreview || a.code === "score-preview");
  const technicalIssues =
    latest?.validationReport.quality?.issues.filter((i) => i.severity !== "info") ?? [];

  return (
    <article className={styles.editionCard}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className={`${styles.serifHeading} text-lg font-bold text-[#241612]`}>
              {edition.title}
            </h3>
            <span className={statusPillClass(edition.status)}>
              {formatStudioStatus(edition.status)}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#6f5c52]">
            {formatInstrumentEs(edition.instrument)} · {formatStudioAccess(edition.accessTier)}
            {source ? ` · derivada de «${source.title}»` : ""}
          </p>
        </div>

        {latest ? (
          <span className={styles.pill}>
            Versión {latest.version} · {formatQualityStatus(latest.validationStatus)}
          </span>
        ) : (
          <span className={styles.pill}>Sin archivos aún</span>
        )}
      </div>

      {edition.parts.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {edition.parts.map((part) => (
            <span key={part.id} className={styles.instrumentChip}>
              {formatInstrumentEs(part.name)}
              {part.staffCount > 1 ? ` · ${part.staffCount} pent.` : ""}
              {part.supportsTablature ? " · Tab" : ""}
            </span>
          ))}
        </div>
      ) : null}

      <HumanQualityBlock report={latest?.validationReport.quality} />

      {primaryAssets.length > 0 ? (
        <div className="mt-4 space-y-2">
          {primaryAssets.map((asset) => (
            <AssetItem key={asset.id} asset={asset} />
          ))}
        </div>
      ) : null}

      <VersionUploadForm
        editionId={edition.id}
        hasExistingVersion={Boolean(latest)}
        disabled={!canUpload}
        onUploaded={onUploaded}
      />

      {systemAssets.length > 0 || technicalIssues.length > 0 ? (
        <details className="mt-4 border-t border-[#f0e6dc] pt-3 text-xs text-[#736157]">
          <summary className="cursor-pointer font-semibold hover:text-[#241612]">
            Detalles técnicos del sistema
          </summary>
          <div className="mt-2.5 space-y-2">
            {allAssets.map((a) => (
              <div key={`tech-${a.id}`} className="flex flex-wrap justify-between gap-2 font-mono text-[11px]">
                <span className="truncate">{a.originalName} ({a.code})</span>
                <span>{a.checksum.slice(0, 12)}</span>
              </div>
            ))}
            {technicalIssues.length > 0 ? (
              <div className="mt-2 border-t border-[#efe5dc] pt-2 font-mono text-[11px] text-[#7c695e]">
                Códigos: {technicalIssues.map((i) => i.code).join(", ")}
              </div>
            ) : null}
          </div>
        </details>
      ) : null}
    </article>
  );
}

export default function WorkManageDrawer({
  work,
  isAdmin,
  actionId,
  onClose,
  onTransition,
  onReload,
}: {
  work: StudioWork;
  isAdmin: boolean;
  actionId: string;
  onClose: () => void;
  onTransition: (work: StudioWork, action: "submit" | "publish" | "reopen") => Promise<void>;
  onReload: () => Promise<void>;
}) {
  const [creatingEd, setCreatingEd] = useState(false);
  const [edMsg, setEdMsg] = useState("");

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const hasVersion = work.editions.some((e) => e.versions.length > 0);
  const hasPublishable = work.editions.some((e) =>
    e.versions.some((v) => v.validationStatus === "valid" || v.validationStatus === "warning"),
  );
  const canUpload = work.status === "draft" || work.status === "review";

  async function createEdition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreatingEd(true);
    setEdMsg("");
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      await jsonRequest(`/api/studio/works/${work.id}/editions`, {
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
      setEdMsg("Edición creada como borrador. Ya puedes subir su partitura.");
      await onReload();
    } catch (caught) {
      setEdMsg(caught instanceof Error ? caught.message : "No se pudo crear la edición.");
    } finally {
      setCreatingEd(false);
    }
  }

  return (
    <div
      className={styles.drawerBackdrop}
      role="dialog"
      aria-modal="true"
      aria-label={`Gestionar ${work.title}`}
      onClick={onClose}
    >
      <div className={styles.drawerSheet} onClick={(e) => e.stopPropagation()}>
        <div className={styles.drawerHeader}>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={statusPillClass(work.status)}>
                  {formatStudioStatus(work.status)}
                </span>
                <span className={styles.pill}>{formatStudioAccess(work.accessTier)}</span>
                {work.priceCents ? (
                  <span className={`${styles.pill} ${styles.pillCopper}`}>
                    ${(work.priceCents / 100).toFixed(2)} USD
                  </span>
                ) : null}
              </div>
              <h2 className={`${styles.serifHeading} mt-2 text-2xl font-bold text-[#241612]`}>
                {work.title}
              </h2>
              <p className="mt-0.5 text-xs text-[#6f5c52]">
                {work.composer} · {formatInstrumentEs(work.instrument)} ·{" "}
                {formatStudioLevel(work.level)} ·{" "}
                {plural(work.editions.length, "edición", "ediciones")}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar panel"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#dfd0c2] text-[#5a463c] hover:border-[#933a20] hover:text-[#933a20]"
            >
              <CloseRoundedIcon sx={{ fontSize: 18 }} />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {hasVersion ? (
              <Link href={`/workspace/${work.slug}`} className={styles.secondaryBtn}>
                <MusicNoteRoundedIcon sx={{ fontSize: 17 }} />
                Abrir en estudio
              </Link>
            ) : null}
            {work.status === "published" ? (
              <Link href={`/obra/${work.slug}`} className={styles.secondaryBtn}>
                Ver ficha pública
              </Link>
            ) : null}
            {(work.status === "blocked" || work.status === "published") ? (
              <button
                type="button"
                disabled={actionId === work.id + "reopen"}
                onClick={() => void onTransition(work, "reopen")}
                className={styles.secondaryBtn}
              >
                <RestartAltRoundedIcon sx={{ fontSize: 17 }} />
                {work.status === "blocked" ? "Reabrir para corregir" : "Nueva revisión en borrador"}
              </button>
            ) : null}
            {work.status === "draft" && hasVersion ? (
              <button
                type="button"
                disabled={!hasPublishable || actionId === work.id + "submit"}
                onClick={() => void onTransition(work, "submit")}
                className={styles.primaryBtn}
              >
                <RateReviewOutlinedIcon sx={{ fontSize: 17 }} />
                Enviar a revisión
              </button>
            ) : null}
            {work.status === "review" && isAdmin ? (
              <button
                type="button"
                disabled={actionId === work.id + "publish"}
                onClick={() => void onTransition(work, "publish")}
                className={styles.primaryBtn}
              >
                <PublishOutlinedIcon sx={{ fontSize: 17 }} />
                Publicar obra
              </button>
            ) : null}
          </div>
        </div>

        <div className={styles.drawerBody}>
          {work.reviewNote ? (
            <div className="rounded-xl border border-[#e4b5b0] bg-[#fdf0ee] px-4 py-3 text-xs leading-5 text-[#8d3027]">
              <strong className="block">Observación editorial:</strong>
              {work.reviewNote}
            </div>
          ) : null}

          <p className="text-sm leading-6 text-[#5f4d44]">{work.summary}</p>

          <div className="space-y-4">
            <h3 className={`${styles.serifHeading} text-xl font-bold text-[#241612]`}>
              Ediciones y arreglos ({work.editions.length})
            </h3>
            {work.editions.map((edition) => (
              <EditionCard
                key={edition.id}
                edition={edition}
                work={work}
                canUpload={canUpload}
                onUploaded={onReload}
              />
            ))}
          </div>

          {/* Nueva edición o arreglo */}
          <details className="rounded-xl border border-[#e5d7c9] bg-[#fffdf9] p-4">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-bold text-[#933a20]">
              <AccountTreeRoundedIcon sx={{ fontSize: 18 }} />
              Añadir nueva edición o arreglo
            </summary>
            {work.status === "draft" ? (
              <form onSubmit={createEdition} className="mt-4 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={styles.fieldLabel} htmlFor="ed-title">
                      Nombre de la edición
                    </label>
                    <input
                      id="ed-title"
                      name="title"
                      required
                      minLength={2}
                      placeholder="Ej. Solo piano (2 manos)"
                      className={styles.fieldInput}
                    />
                  </div>
                  <div>
                    <label className={styles.fieldLabel} htmlFor="ed-inst">
                      Instrumento o ensamble
                    </label>
                    <input
                      id="ed-inst"
                      name="instrument"
                      required
                      minLength={2}
                      placeholder="Ej. Piano"
                      className={styles.fieldInput}
                    />
                  </div>
                  <div>
                    <label className={styles.fieldLabel} htmlFor="ed-source">
                      Basada en
                    </label>
                    <select id="ed-source" name="sourceEditionId" defaultValue="" className={styles.fieldInput}>
                      <option value="">Edición independiente</option>
                      {work.editions.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={styles.fieldLabel} htmlFor="ed-tier">
                      Acceso
                    </label>
                    <select id="ed-tier" name="accessTier" defaultValue="free" className={styles.fieldInput}>
                      <option value="free">Gratis</option>
                      <option value="premium">Membresía</option>
                      <option value="mixed">Membresía + venta</option>
                    </select>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button type="submit" disabled={creatingEd} className={styles.primaryBtn}>
                    {creatingEd ? "Creando…" : "Crear edición"}
                  </button>
                  {edMsg ? <span className="text-xs font-medium text-[#6f5c52]">{edMsg}</span> : null}
                </div>
              </form>
            ) : (
              <p className="mt-3 text-xs leading-5 text-[#6f5c52]">
                Para añadir una nueva edición (por ejemplo, una versión solo piano o un arreglo para
                guitarra), pulsa primero <strong>«Nueva revisión en borrador»</strong> en la parte
                superior.
              </p>
            )}
          </details>
        </div>
      </div>
    </div>
  );
}
