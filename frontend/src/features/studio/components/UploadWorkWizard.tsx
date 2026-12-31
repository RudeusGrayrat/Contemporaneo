"use client";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import { DragEvent, useRef, useState } from "react";
import {
  formatBytes,
  parseMusicXmlFile,
  type ParsedMusicXml,
  type StudioFieldKey,
} from "../musicXmlClientParser";
import StudioScorePreview from "./StudioScorePreview";
import styles from "./studio.module.css";

type ApiError = { error?: string; message?: string | string[] };
type CreatedWorkResponse = {
  work?: { id: string; editions?: Array<{ id: string }> };
  id?: string;
  editions?: Array<{ id: string }>;
};

type OptionalFiles = {
  midi: File | null;
  pdf: File | null;
  audio: File | null;
};

type WizardStep = 1 | 2 | 3;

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

const EMPTY_DETECTED: Record<StudioFieldKey, boolean> = {
  title: false,
  composer: false,
  arranger: false,
  instrument: false,
  summary: false,
  tempo: false,
  musicalKey: false,
  timeSignature: false,
  level: false,
};

export default function UploadWorkWizard({
  isAdmin,
  onCancel,
  onCompleted,
}: {
  isAdmin: boolean;
  onCancel: () => void;
  onCompleted: (createdWorkId: string, notice: string) => Promise<void>;
}) {
  const [step, setStep] = useState<WizardStep>(1);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [parsed, setParsed] = useState<ParsedMusicXml | null>(null);
  const [optionalFiles, setOptionalFiles] = useState<OptionalFiles>({
    midi: null,
    pdf: null,
    audio: null,
  });

  // Form fields
  const [title, setTitle] = useState("");
  const [composer, setComposer] = useState("");
  const [arranger, setArranger] = useState("");
  const [instrument, setInstrument] = useState("");
  const [summary, setSummary] = useState("");
  const [tempo, setTempo] = useState("");
  const [musicalKey, setMusicalKey] = useState("");
  const [timeSignature, setTimeSignature] = useState("");
  const [level, setLevel] = useState<"beginner" | "intermediate" | "advanced" | "virtuoso">("beginner");
  const [tags, setTags] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [licenseCode, setLicenseCode] = useState("platform-standard");
  const [detected, setDetected] = useState<Record<StudioFieldKey, boolean>>(EMPTY_DETECTED);

  // Step 3 monetization
  const [tierChoice, setTierChoice] = useState<"free" | "premium" | "mixed">("free");
  const [onlySingleSale, setOnlySingleSale] = useState(false);
  const [priceUsd, setPriceUsd] = useState("4.99");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const midiRef = useRef<HTMLInputElement>(null);
  const pdfRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLInputElement>(null);

  function markEdited(field: StudioFieldKey) {
    setDetected((prev) => (prev[field] ? { ...prev, [field]: false } : prev));
  }

  async function handleScoreFile(file: File | undefined | null) {
    if (!file) return;
    setError("");
    setParsing(true);
    try {
      const result = await parseMusicXmlFile(file);
      setParsed(result);
      setTitle(result.title);
      setComposer(result.composer);
      setArranger(result.arranger);
      setInstrument(result.instrument);
      setSummary(result.summary);
      setTempo(result.tempo !== null ? String(result.tempo) : "");
      setMusicalKey(result.musicalKey);
      setTimeSignature(result.timeSignature);
      setLevel(result.level);
      setDetected(result.detected);
      setStep(2);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo leer el archivo MusicXML.");
    } finally {
      setParsing(false);
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    void handleScoreFile(file);
  }

  function validateMetadata(): string | null {
    if (title.trim().length < 2) return "Escribe un título de al menos 2 caracteres.";
    if (composer.trim().length < 2) return "Indica el nombre del compositor (mínimo 2 caracteres).";
    if (instrument.trim().length < 2) return "Indica el instrumento o ensamble principal.";
    if (summary.trim().length < 10) return "Añade una breve descripción (mínimo 10 caracteres).";
    if (tempo.trim()) {
      const t = Number(tempo.trim());
      if (!Number.isFinite(t) || t < 20 || t > 400) {
        return "El tempo debe estar entre 20 y 400 BPM.";
      }
    }
    if (timeSignature.trim() && !/^\d{1,2}\/\d{1,2}$/.test(timeSignature.trim())) {
      return "El compás debe tener el formato 4/4, 3/4, 6/8, etc.";
    }
    return null;
  }

  function effectiveAccessTier(): "free" | "premium" | "mixed" | "single_sale" {
    if (tierChoice === "mixed" && onlySingleSale) return "single_sale";
    return tierChoice;
  }

  function parsedPriceCents(): number | undefined {
    const tier = effectiveAccessTier();
    if (tier !== "mixed" && tier !== "single_sale") return undefined;
    const num = Number(priceUsd.replace(",", "."));
    if (!Number.isFinite(num) || num <= 0) return undefined;
    return Math.round(num * 100);
  }

  async function saveWork(intent: "draft" | "submit" | "publish") {
    const metaErr = validateMetadata();
    if (metaErr) {
      setError(metaErr);
      setStep(2);
      return;
    }
    const accessTier = effectiveAccessTier();
    const priceCents = parsedPriceCents();
    if ((accessTier === "mixed" || accessTier === "single_sale") && !priceCents) {
      setError("Indica un precio válido en USD para la venta suelta.");
      setStep(3);
      return;
    }

    setSaving(true);
    setError("");
    try {
      const createdRaw = await jsonRequest<CreatedWorkResponse>("/api/studio/works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          summary: summary.trim(),
          composer: composer.trim(),
          arranger: arranger.trim() || undefined,
          instrument: instrument.trim(),
          level,
          tempo: tempo.trim() ? Math.round(Number(tempo.trim())) : undefined,
          musicalKey: musicalKey.trim() || undefined,
          timeSignature: timeSignature.trim() || undefined,
          accessTier,
          priceCents,
          youtubeUrl: youtubeUrl.trim() || undefined,
          licenseCode,
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });

      const createdWork = createdRaw.work ?? createdRaw;
      const workId = createdWork.id;
      const editionId = createdWork.editions?.[0]?.id;
      if (!workId) throw new Error("El servidor no devolvió el identificador de la obra.");

      let qualityStatus: string | null = null;
      if (parsed && editionId) {
        const fd = new FormData();
        fd.set("score", parsed.cleanFile);
        if (optionalFiles.midi) fd.set("midi", optionalFiles.midi);
        if (optionalFiles.pdf) fd.set("pdf", optionalFiles.pdf);
        if (optionalFiles.audio) fd.set("audio", optionalFiles.audio);

        const uploadRes = await fetch(`/api/studio/editions/${editionId}/versions`, {
          method: "POST",
          body: fd,
        });
        const uploadPayload = (await uploadRes.json().catch(() => ({}))) as {
          version?: { validationStatus?: string };
        } & ApiError;
        if (!uploadRes.ok) {
          await onCompleted(
            workId,
            `Se creó el borrador "${title.trim()}", pero no se pudo adjuntar el archivo: ${errorMessage(uploadPayload)}`,
          );
          return;
        }
        qualityStatus = uploadPayload.version?.validationStatus ?? "valid";
      }

      if (qualityStatus === "blocked") {
        await onCompleted(
          workId,
          `Borrador "${title.trim()}" guardado con observaciones bloqueantes en el control musical. Revisa el detalle para corregirlas.`,
        );
        return;
      }

      if (intent === "submit" || intent === "publish") {
        await jsonRequest(`/api/studio/works/${workId}/submit`, { method: "POST" });
      }
      if (intent === "publish" && isAdmin) {
        await jsonRequest(`/api/studio/works/${workId}/publish`, { method: "PATCH" });
        await onCompleted(workId, `"${title.trim()}" publicada en el catálogo.`);
        return;
      }
      if (intent === "submit") {
        await onCompleted(workId, `"${title.trim()}" enviada a revisión editorial.`);
        return;
      }
      await onCompleted(
        workId,
        parsed
          ? `Borrador "${title.trim()}" guardado con su partitura analizada.`
          : `Borrador "${title.trim()}" creado. Puedes subir su MusicXML cuando estés listo.`,
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo guardar la obra.");
    } finally {
      setSaving(false);
    }
  }

  const priceNumber = Number(priceUsd.replace(",", "."));
  const netCreatorUsd = Number.isFinite(priceNumber) && priceNumber > 0 ? priceNumber * 0.7 : 0;

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5f4d44] transition hover:text-[#933a20]"
      >
        <ArrowBackRoundedIcon sx={{ fontSize: 18 }} />
        Volver al Estudio
      </button>

      {/* Cabecera con stepper de 3 pasos */}
      <div className="flex flex-col justify-between gap-5 border-b border-[#e4d6c9] pb-5 lg:flex-row lg:items-end">
        <div>
          <h1 className={`${styles.serifHeading} text-3xl font-bold text-[#241612] sm:text-4xl`}>
            Subir nueva obra
          </h1>
          <p className="mt-1.5 text-sm text-[#6b584d]">
            Sube tu archivo y nuestro sistema completará la ficha técnica automáticamente.
          </p>
        </div>

        <nav className={styles.stepper} aria-label="Pasos para subir obra">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`${styles.stepItem} ${step > 1 ? styles.stepDone : styles.stepActive}`}
          >
            <span className={styles.stepDot}>
              {step > 1 ? <CheckRoundedIcon sx={{ fontSize: 13 }} /> : null}
            </span>
            <span>1. Subir archivo{step > 1 ? " ✓" : ""}</span>
          </button>
          <span className={`${styles.stepLine} ${step > 1 ? styles.stepLineDone : ""}`} aria-hidden="true" />
          <button
            type="button"
            onClick={() => setStep(2)}
            className={`${styles.stepItem} ${step === 2 ? styles.stepActive : step > 2 ? styles.stepDone : ""}`}
          >
            <span className={styles.stepDot}>
              {step > 2 ? <CheckRoundedIcon sx={{ fontSize: 13 }} /> : null}
            </span>
            <span>2. Revisar datos</span>
          </button>
          <span className={`${styles.stepLine} ${step > 2 ? styles.stepLineDone : ""}`} aria-hidden="true" />
          <button
            type="button"
            onClick={() => {
              if (!validateMetadata()) {
                setError("");
                setStep(3);
              } else {
                setStep(2);
                setError(validateMetadata() || "");
              }
            }}
            className={`${styles.stepItem} ${step === 3 ? styles.stepActive : ""}`}
          >
            <span className={styles.stepDot} />
            <span>3. Precio y publicar</span>
          </button>
        </nav>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-[#e3b8ad] bg-[#fdf1ed] px-4 py-3 text-sm font-medium text-[#8a3023]"
        >
          {error}
        </div>
      ) : null}

      <input
        ref={fileInputRef}
        type="file"
        accept=".musicxml,.xml"
        aria-label="Seleccionar archivo MusicXML"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          void handleScoreFile(file);
        }}
      />

      {/* PASO 1: Subir archivo */}
      {step === 1 ? (
        <div className={styles.wizardCard}>
          <div
            role="button"
            tabIndex={0}
            aria-label="Arrastra o selecciona tu archivo MusicXML"
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`${styles.dropzone} ${dragging ? styles.dropzoneActive : ""}`}
          >
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#f4e2d5] text-[#933a20]">
              <CloudUploadOutlinedIcon sx={{ fontSize: 30 }} />
            </span>
            <div>
              <h2 className={`${styles.serifHeading} text-2xl font-bold text-[#241612]`}>
                {parsing ? "Analizando partitura…" : "Arrastra tu archivo MusicXML aquí"}
              </h2>
              <p className="mt-1.5 text-sm text-[#6b584d]">
                o haz clic para elegir un archivo <strong className="text-[#2c1b15]">.musicxml</strong> o{" "}
                <strong className="text-[#2c1b15]">.xml</strong> (máx. 25 MB)
              </p>
            </div>
            <p className="max-w-md text-xs leading-5 text-[#7c695e]">
              Detectaremos automáticamente el título, compositor, pistas, tempo, tonalidad, compás y
              los primeros compases de vista previa. Podrás editar todo en el siguiente paso.
            </p>
            <span className={`${styles.primaryBtn} mt-1 pointer-events-none`}>
              Seleccionar partitura
            </span>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#efe5dc] pt-4 text-xs text-[#6f5c52]">
            <span>Tu obra se mantiene privada hasta que decidas enviarla a revisión o publicarla.</span>
            <button
              type="button"
              onClick={() => {
                setError("");
                setStep(2);
              }}
              className="font-bold text-[#933a20] hover:underline"
            >
              Empezar sin archivo (borrador vacío) →
            </button>
          </div>
        </div>
      ) : null}

      {/* PASO 2: Revisar datos (layout 2 columnas igual al mockup) */}
      {step === 2 ? (
        <div className={styles.wizardGrid}>
          {/* Columna izquierda: archivo, preview real, instrumentos, control y adjuntos opcionales */}
          <div className={styles.wizardCard}>
            {parsed ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f4ebe2] text-[#5c463b]">
                      <DescriptionOutlinedIcon />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#241612]">
                        {parsed.originalName}{" "}
                        <span className="font-normal text-[#7a685e]">· {formatBytes(parsed.sizeBytes)}</span>
                      </p>
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#e6f3e8] px-2.5 py-0.5 text-[11px] font-bold text-[#2b6536]">
                        Analizado automáticamente
                        <CheckRoundedIcon sx={{ fontSize: 13 }} />
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="shrink-0 text-xs font-bold text-[#933a20] underline underline-offset-2 hover:text-[#7c2e17]"
                  >
                    Cambiar archivo
                  </button>
                </div>

                <StudioScorePreview xml={parsed.previewXml} title={title || parsed.title} />

                <div className="mt-5">
                  <p className="text-xs font-bold text-[#2c1b15]">
                    Instrumentos detectados ({parsed.parts.length})
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {parsed.parts.map((part) => (
                      <span key={part.id} className={styles.instrumentChip}>
                        {part.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div
                  className={`mt-4 ${
                    parsed.quickChecks.status === "ready"
                      ? styles.qualityStripOk
                      : styles.qualityStripWarn
                  }`}
                >
                  {parsed.quickChecks.status === "ready" ? (
                    <CheckRoundedIcon sx={{ fontSize: 16 }} />
                  ) : (
                    <WarningAmberRoundedIcon sx={{ fontSize: 16 }} />
                  )}
                  <span>Control musical: {parsed.quickChecks.summary}</span>
                </div>
                {parsed.quickChecks.warnings.length > 0 ? (
                  <ul className="mt-2 space-y-1 text-xs text-[#7c5c26]">
                    {parsed.quickChecks.warnings.map((w, idx) => (
                      <li key={idx}>• {w}</li>
                    ))}
                  </ul>
                ) : null}
              </>
            ) : (
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={`${styles.dropzone} min-h-[260px] ${dragging ? styles.dropzoneActive : ""}`}
              >
                <CloudUploadOutlinedIcon className="text-[#933a20]" sx={{ fontSize: 28 }} />
                <p className="text-sm font-bold text-[#241612]">
                  {parsing ? "Analizando partitura…" : "Adjuntar archivo MusicXML (opcional ahora)"}
                </p>
                <p className="text-xs text-[#6f5c52]">
                  Puedes guardar un borrador vacío o soltar un archivo para autocompletar la ficha.
                </p>
              </div>
            )}

            {/* Archivos complementarios opcionales */}
            <div className="mt-5">
              <div
                role="button"
                tabIndex={0}
                onClick={() => pdfRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") pdfRef.current?.click();
                }}
                className={styles.compactDropzone}
              >
                <span className="text-xs font-bold text-[#4a372f]">
                  + Añadir PDF, MIDI o audio opcional
                </span>
                <span className="text-[11px] text-[#7c6a60]">
                  Formatos complementarios para enriquecer la edición
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => midiRef.current?.click()}
                  className="rounded-full border border-[#dfd0c2] bg-[#fcf8f3] px-3 py-1 text-[11px] font-semibold text-[#5a463c] hover:border-[#933a20] hover:text-[#933a20]"
                >
                  {optionalFiles.midi ? `MIDI: ${optionalFiles.midi.name}` : "+ MIDI"}
                </button>
                <button
                  type="button"
                  onClick={() => pdfRef.current?.click()}
                  className="rounded-full border border-[#dfd0c2] bg-[#fcf8f3] px-3 py-1 text-[11px] font-semibold text-[#5a463c] hover:border-[#933a20] hover:text-[#933a20]"
                >
                  {optionalFiles.pdf ? `PDF: ${optionalFiles.pdf.name}` : "+ PDF"}
                </button>
                <button
                  type="button"
                  onClick={() => audioRef.current?.click()}
                  className="rounded-full border border-[#dfd0c2] bg-[#fcf8f3] px-3 py-1 text-[11px] font-semibold text-[#5a463c] hover:border-[#933a20] hover:text-[#933a20]"
                >
                  {optionalFiles.audio ? `Audio: ${optionalFiles.audio.name}` : "+ Audio"}
                </button>

                {(optionalFiles.midi || optionalFiles.pdf || optionalFiles.audio) ? (
                  <button
                    type="button"
                    aria-label="Quitar archivos complementarios"
                    onClick={() => setOptionalFiles({ midi: null, pdf: null, audio: null })}
                    className="inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-[11px] font-semibold text-[#8a3023] hover:bg-[#fdf1ed]"
                  >
                    <CloseRoundedIcon sx={{ fontSize: 13 }} />
                    Quitar
                  </button>
                ) : null}
              </div>

              <input
                ref={midiRef}
                type="file"
                accept=".mid,.midi"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  e.target.value = "";
                  if (file) setOptionalFiles((p) => ({ ...p, midi: file }));
                }}
              />
              <input
                ref={pdfRef}
                type="file"
                accept=".pdf"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  e.target.value = "";
                  if (file) setOptionalFiles((p) => ({ ...p, pdf: file }));
                }}
              />
              <input
                ref={audioRef}
                type="file"
                accept=".mp3,.wav,.flac,.ogg,.m4a"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  e.target.value = "";
                  if (file) setOptionalFiles((p) => ({ ...p, audio: file }));
                }}
              />
            </div>
          </div>

          {/* Columna derecha: Datos detectados 100% editables */}
          <div className={styles.wizardCard}>
            <h2 className={`${styles.serifHeading} text-2xl font-bold text-[#241612]`}>
              Datos detectados (puedes editar cualquier campo)
            </h2>
            <p className="mt-1 text-xs text-[#6f5c52]">
              {parsed
                ? "Hemos extraído los metadatos de tu archivo MusicXML. Revisa y ajusta lo que necesites."
                : "Completa los datos principales de tu obra. Podrás adjuntar el archivo ahora o después."}
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label className={styles.fieldLabel} htmlFor="w-title">
                  Título
                  {detected.title ? <span className={styles.detectedBadge}>Detectado</span> : null}
                </label>
                <input
                  id="w-title"
                  value={title}
                  maxLength={140}
                  placeholder="Ej. Sonata en do menor"
                  onChange={(e) => {
                    setTitle(e.target.value);
                    markEdited("title");
                  }}
                  className={styles.fieldInput}
                />
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className={styles.fieldLabel} htmlFor="w-composer">
                    Compositor
                    {detected.composer ? <span className={styles.detectedBadge}>Detectado</span> : null}
                  </label>
                  <input
                    id="w-composer"
                    value={composer}
                    placeholder="Nombre del compositor"
                    onChange={(e) => {
                      setComposer(e.target.value);
                      markEdited("composer");
                    }}
                    className={styles.fieldInput}
                  />
                </div>
                <div>
                  <label className={styles.fieldLabel} htmlFor="w-arranger">
                    Arreglista
                    {detected.arranger ? <span className={styles.detectedBadge}>Detectado</span> : null}
                  </label>
                  <input
                    id="w-arranger"
                    value={arranger}
                    placeholder="Opcional"
                    onChange={(e) => {
                      setArranger(e.target.value);
                      markEdited("arranger");
                    }}
                    className={styles.fieldInput}
                  />
                </div>
              </div>

              <div>
                <label className={styles.fieldLabel} htmlFor="w-instrument">
                  Instrumento o ensamble
                  {detected.instrument ? <span className={styles.detectedBadge}>Detectado</span> : null}
                </label>
                <input
                  id="w-instrument"
                  value={instrument}
                  placeholder="Ej. Piano, Guitarra clásica o Ensamble de cámara"
                  onChange={(e) => {
                    setInstrument(e.target.value);
                    markEdited("instrument");
                  }}
                  className={styles.fieldInput}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className={styles.fieldLabel} htmlFor="w-tempo">
                    Tempo
                    {detected.tempo ? <span className={styles.detectedBadge}>Detectado</span> : null}
                  </label>
                  <input
                    id="w-tempo"
                    type="number"
                    min={20}
                    max={400}
                    value={tempo}
                    placeholder="BPM"
                    onChange={(e) => {
                      setTempo(e.target.value);
                      markEdited("tempo");
                    }}
                    className={styles.fieldInput}
                  />
                </div>
                <div>
                  <label className={styles.fieldLabel} htmlFor="w-key">
                    Tonalidad
                    {detected.musicalKey ? <span className={styles.detectedBadge}>Detectado</span> : null}
                  </label>
                  <input
                    id="w-key"
                    value={musicalKey}
                    placeholder="Ej. Re m"
                    onChange={(e) => {
                      setMusicalKey(e.target.value);
                      markEdited("musicalKey");
                    }}
                    className={styles.fieldInput}
                  />
                </div>
                <div>
                  <label className={styles.fieldLabel} htmlFor="w-time">
                    Compás
                    {detected.timeSignature ? <span className={styles.detectedBadge}>Detectado</span> : null}
                  </label>
                  <input
                    id="w-time"
                    value={timeSignature}
                    placeholder="4/4"
                    onChange={(e) => {
                      setTimeSignature(e.target.value);
                      markEdited("timeSignature");
                    }}
                    className={styles.fieldInput}
                  />
                </div>
                <div>
                  <label className={styles.fieldLabel} htmlFor="w-level">
                    Dificultad
                    {detected.level ? <span className={styles.detectedBadge}>Detectado</span> : null}
                  </label>
                  <select
                    id="w-level"
                    value={level}
                    onChange={(e) => {
                      setLevel(e.target.value as typeof level);
                      markEdited("level");
                    }}
                    className={styles.fieldInput}
                  >
                    <option value="beginner">Inicial</option>
                    <option value="intermediate">Intermedio</option>
                    <option value="advanced">Avanzado</option>
                    <option value="virtuoso">Virtuoso</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={styles.fieldLabel} htmlFor="w-summary">
                  Descripción
                  {detected.summary ? <span className={styles.detectedBadge}>Detectado</span> : null}
                </label>
                <textarea
                  id="w-summary"
                  value={summary}
                  maxLength={2000}
                  placeholder="Describe brevemente el arreglo, la instrumentación o consejos de estudio."
                  onChange={(e) => {
                    setSummary(e.target.value);
                    markEdited("summary");
                  }}
                  className={styles.fieldTextarea}
                />
              </div>

              {/* Acordeón colapsado por defecto para campos secundarios */}
              <details className="rounded-xl border border-[#e6d9cc] bg-[#faf5ee] px-4 py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-bold text-[#4a372f]">
                  <span>Etiquetas, YouTube y licencia (opcional)</span>
                  <ExpandMoreRoundedIcon sx={{ fontSize: 18 }} />
                </summary>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={styles.fieldLabel} htmlFor="w-tags">
                      Etiquetas (separadas por coma)
                    </label>
                    <input
                      id="w-tags"
                      value={tags}
                      placeholder="piano, estudio, cámara"
                      onChange={(e) => setTags(e.target.value)}
                      className={styles.fieldInput}
                    />
                  </div>
                  <div>
                    <label className={styles.fieldLabel} htmlFor="w-yt">
                      Video de referencia en YouTube
                    </label>
                    <input
                      id="w-yt"
                      value={youtubeUrl}
                      placeholder="https://youtu.be/..."
                      onChange={(e) => setYoutubeUrl(e.target.value)}
                      className={styles.fieldInput}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={styles.fieldLabel} htmlFor="w-license">
                      Licencia
                    </label>
                    <select
                      id="w-license"
                      value={licenseCode}
                      onChange={(e) => setLicenseCode(e.target.value)}
                      className={styles.fieldInput}
                    >
                      <option value="platform-standard">Estándar Contemporáneo</option>
                      <option value="all-rights-reserved">Todos los derechos reservados</option>
                    </select>
                  </div>
                </div>
              </details>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#efe5dc] pt-5">
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveWork("draft")}
                className={styles.secondaryBtn}
              >
                {saving ? "Guardando…" : "Guardar borrador"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  const msg = validateMetadata();
                  if (msg) {
                    setError(msg);
                    return;
                  }
                  setError("");
                  setStep(3);
                }}
                className={styles.primaryBtn}
              >
                Continuar a monetización
                <ArrowForwardRoundedIcon sx={{ fontSize: 17 }} />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* PASO 3: Precio y publicar */}
      {step === 3 ? (
        <div className={styles.wizardCard}>
          <div className="max-w-3xl">
            <h2 className={`${styles.serifHeading} text-2xl font-bold text-[#241612]`}>
              Elige cómo compartir «{title || "tu obra"}»
            </h2>
            <p className="mt-1 text-sm text-[#6b584d]">
              Puedes cambiar el modelo de acceso más adelante abriendo una revisión editorial.
            </p>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <button
              type="button"
              onClick={() => {
                setTierChoice("free");
                setOnlySingleSale(false);
              }}
              className={`${styles.tierCard} ${tierChoice === "free" ? styles.tierCardActive : ""}`}
            >
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#933a20]">
                Acceso libre
              </span>
              <strong className={`${styles.serifHeading} text-2xl text-[#241612]`}>Gratis</strong>
              <span className="text-xs leading-5 text-[#6b584d]">
                Ideal para ganar seguidores y visibilidad en la biblioteca pública.
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTierChoice("premium");
                setOnlySingleSale(false);
              }}
              className={`${styles.tierCard} ${tierChoice === "premium" ? styles.tierCardActive : ""}`}
            >
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#933a20]">
                Suscripción
              </span>
              <strong className={`${styles.serifHeading} text-2xl text-[#241612]`}>
                Solo membresía
              </strong>
              <span className="text-xs leading-5 text-[#6b584d]">
                Disponible para miembros Plus y Pro. Participa del reparto mensual por uso.
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTierChoice("mixed")}
              className={`${styles.tierCard} ${tierChoice === "mixed" ? styles.tierCardActive : ""}`}
            >
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#933a20]">
                Recomendado
              </span>
              <strong className={`${styles.serifHeading} text-2xl text-[#241612]`}>
                Membresía + Venta suelta
              </strong>
              <span className="text-xs leading-5 text-[#6b584d]">
                Los miembros estudian con su plan y cualquier músico puede comprar tu edición aparte.
              </span>
            </button>
          </div>

          {tierChoice === "mixed" ? (
            <div className="mt-6 max-w-xl rounded-xl border border-[#e6d9cc] bg-[#faf5ee] p-5">
              <label className={styles.fieldLabel} htmlFor="w-price">
                Precio de venta suelta (USD)
              </label>
              <input
                id="w-price"
                type="number"
                min={0.5}
                max={500}
                step="0.01"
                value={priceUsd}
                onChange={(e) => setPriceUsd(e.target.value)}
                className={styles.fieldInput}
              />
              <p className="mt-3 text-sm font-medium text-[#2c1b15]">
                Si cobras{" "}
                <strong className="text-[#933a20]">
                  ${Number.isFinite(priceNumber) && priceNumber > 0 ? priceNumber.toFixed(2) : "0.00"} USD
                </strong>
                , recibes{" "}
                <strong className="text-[#2b6536]">${netCreatorUsd.toFixed(2)} USD</strong> por venta
                (70% neto).
              </p>

              <label className="mt-4 flex cursor-pointer items-center gap-2 text-xs font-medium text-[#5b483f]">
                <input
                  type="checkbox"
                  checked={onlySingleSale}
                  onChange={(e) => setOnlySingleSale(e.target.checked)}
                  className="h-4 w-4 accent-[#933a20]"
                />
                Ofrecer solo como venta suelta (excluir de la membresía)
              </label>
            </div>
          ) : null}

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#efe5dc] pt-5">
            <button
              type="button"
              disabled={saving}
              onClick={() => setStep(2)}
              className={styles.secondaryBtn}
            >
              ← Volver a datos
            </button>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveWork("draft")}
                className={styles.secondaryBtn}
              >
                {saving ? "Guardando…" : "Guardar borrador"}
              </button>
              <button
                type="button"
                disabled={saving || !parsed}
                title={parsed ? undefined : "Adjunta primero una partitura MusicXML para publicar"}
                onClick={() => void saveWork(isAdmin ? "publish" : "submit")}
                className={styles.primaryBtn}
              >
                {saving
                  ? "Procesando…"
                  : isAdmin
                    ? "Publicar obra"
                    : "Enviar a revisión"}
              </button>
            </div>
          </div>
          {!parsed ? (
            <p className="mt-3 text-right text-xs text-[#7d695e]">
              Sin archivo MusicXML solo puedes guardar la obra como borrador.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
