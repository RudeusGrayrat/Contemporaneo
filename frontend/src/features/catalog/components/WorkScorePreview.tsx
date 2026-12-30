"use client";

import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import { useEffect, useRef, useState } from "react";
import type { AlphaTabApi } from "@coderline/alphatab";
import styles from "./catalog.module.css";

const SOUND_FONT_URL =
  process.env.NEXT_PUBLIC_ALPHATAB_SOUNDFONT_URL?.trim() || "/soundfont/sonivox.sf3";
const PREVIEW_SECONDS = 30;
const PREVIEW_MS = PREVIEW_SECONDS * 1000;

function formatSec(ms: number): string {
  const s = Math.max(0, Math.min(PREVIEW_SECONDS, Math.floor(ms / 1000)));
  return `0:${String(s).padStart(2, "0")}`;
}

export default function WorkScorePreview({
  slug,
  editionId,
  title,
  composer,
  editionLabel,
}: {
  slug: string;
  editionId?: string;
  title: string;
  composer: string;
  editionLabel: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<AlphaTabApi | null>(null);
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [errorText, setErrorText] = useState("");
  const [playerReady, setPlayerReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [posMs, setPosMs] = useState(0);
  const [effectiveDurationMs, setEffectiveDurationMs] = useState(PREVIEW_MS);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    setPhase("loading");
    setErrorText("");
    setPlayerReady(false);
    setPlaying(false);
    setPosMs(0);
    setEffectiveDurationMs(PREVIEW_MS);

    let localApi: AlphaTabApi | null = null;

    (async () => {
      try {
        const query = editionId ? `?edition=${encodeURIComponent(editionId)}` : "";
        const manifestRes = await fetch(
          `/api/playback/works/${encodeURIComponent(slug)}/manifest${query}`,
          { cache: "no-store" },
        );
        const manifest = await manifestRes.json().catch(() => null);
        if (cancelled) return;
        const sourceUrl: string | undefined = manifest?.source?.url;
        if (!manifestRes.ok || !sourceUrl) {
          throw new Error(
            manifest?.message ||
              manifest?.error ||
              "La vista previa de esta edición no está disponible públicamente.",
          );
        }

        const fileRes = await fetch(sourceUrl, { cache: "no-store" });
        if (cancelled) return;
        if (!fileRes.ok) {
          throw new Error("No se pudo cargar la partitura de vista previa.");
        }
        const scoreBytes = new Uint8Array(await fileRes.arrayBuffer());
        if (cancelled) return;

        const alphaTab = await import("@coderline/alphatab");
        if (cancelled) return;

        container.innerHTML = "";
        const api = new alphaTab.AlphaTabApi(container, {
          core: {
            fontDirectory: "/font/",
            useWorkers: true,
          },
          notation: {
            elements: new Map([
              [alphaTab.NotationElement.ScoreCopyright, false],
              [alphaTab.NotationElement.ScoreTitle, false],
              [alphaTab.NotationElement.ScoreSubTitle, false],
              [alphaTab.NotationElement.ScoreArtist, false],
              [alphaTab.NotationElement.ScoreWords, false],
              [alphaTab.NotationElement.ScoreMusic, false],
              [alphaTab.NotationElement.ScoreWordsAndMusic, false],
            ]),
          },
          display: {
            layoutMode: alphaTab.LayoutMode.Page,
            staveProfile: alphaTab.StaveProfile.Default,
            scale: 0.78,
            barsPerRow: 3,
            padding: [16, 18, 18, 18],
          },
          player: {
            playerMode: alphaTab.PlayerMode.Disabled,
            soundFont: SOUND_FONT_URL,
            enableCursor: true,
            enableAnimatedBeatCursor: true,
            enableElementHighlighting: false,
            enableUserInteraction: false,
          },
        });

        localApi = api;
        apiRef.current = api;

        api.renderFinished.on(() => {
          if (cancelled) return;
          setPhase("ready");
          if (api.settings.player.playerMode === alphaTab.PlayerMode.Disabled) {
            api.settings.player.playerMode = alphaTab.PlayerMode.EnabledSynthesizer;
            api.updateSettings();
            api.masterVolume = 0.9;
          }
        });

        api.playerReady.on(() => {
          if (cancelled) return;
          setPlayerReady(true);
        });

        api.playerStateChanged.on((ev) => {
          if (cancelled) return;
          setPlaying(ev.state === 1);
        });

        api.playerPositionChanged.on((ev) => {
          if (cancelled) return;
          const cap = Math.min(PREVIEW_MS, ev.endTime > 0 ? ev.endTime : PREVIEW_MS);
          setEffectiveDurationMs(cap);
          setPosMs(Math.min(cap, ev.currentTime));
          if (ev.currentTime >= PREVIEW_MS) {
            api.pause();
            api.timePosition = 0;
            setPosMs(0);
          }
        });

        api.playerFinished.on(() => {
          if (cancelled) return;
          setPlaying(false);
          setPosMs(0);
        });

        api.error.on((err) => {
          if (cancelled) return;
          setPhase("error");
          setErrorText(err.message || "No se pudo renderizar la partitura.");
        });

        if (!api.load(scoreBytes)) {
          throw new Error("El archivo de esta edición no tiene un formato compatible.");
        }
      } catch (caught) {
        if (cancelled) return;
        setPhase("error");
        setErrorText(
          caught instanceof Error ? caught.message : "No se pudo cargar la vista previa.",
        );
      }
    })();

    return () => {
      cancelled = true;
      apiRef.current = null;
      try {
        localApi?.stop();
        localApi?.destroy();
      } catch {
        // Ignorar errores al limpiar instancia previa
      }
    };
  }, [slug, editionId]);

  function handleTogglePlay() {
    const api = apiRef.current;
    if (!api || !playerReady) return;
    if (playing) {
      api.pause();
      return;
    }
    if (posMs >= effectiveDurationMs - 200) {
      api.timePosition = 0;
      setPosMs(0);
    }
    api.play();
  }

  const progressPct =
    effectiveDurationMs > 0 ? Math.min(100, (posMs / effectiveDurationMs) * 100) : 0;

  return (
    <section className={styles.scoreSheetCard} aria-label="Vista previa de la partitura">
      <header className={styles.scoreSheetTop}>
        <span className="truncate font-medium text-[#6e5a4f]">
          {title} · {composer}
        </span>
        <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.14em] text-[#8d3f21]">
          {editionLabel}
        </span>
      </header>

      <div className={styles.scoreSheetTitleBlock}>
        <h2>{title}</h2>
        <p>{composer}</p>
      </div>

      <div className={styles.scoreSheetViewport}>
        {phase === "loading" ? (
          <div className="grid h-[320px] place-items-center text-sm font-medium text-[#7b675c]">
            Preparando primeros compases…
          </div>
        ) : null}

        {phase === "error" ? (
          <div className="grid min-h-[240px] place-items-center px-6 py-12 text-center">
            <p className="max-w-md text-sm leading-6 text-[#68574f]">
              {errorText || "Esta edición requiere abrir el estudio para visualizarse."}
            </p>
          </div>
        ) : null}

        <div
          ref={containerRef}
          className={phase === "error" ? "hidden" : "w-full"}
          style={{ minHeight: phase === "loading" ? 0 : 280 }}
        />

        {phase === "ready" ? <div className={styles.scoreSheetFade} aria-hidden="true" /> : null}
      </div>

      <footer className={styles.scoreSheetBar}>
        <button
          type="button"
          onClick={handleTogglePlay}
          disabled={!playerReady || phase !== "ready"}
          className={styles.scorePlayBtn}
        >
          {playing ? (
            <PauseRoundedIcon sx={{ fontSize: 18 }} />
          ) : (
            <PlayArrowRoundedIcon sx={{ fontSize: 18 }} />
          )}
          <span>
            {playing ? "Pausar vista previa" : "Escuchar vista previa"}
          </span>
        </button>

        <span className="shrink-0 text-xs font-semibold tabular-nums text-[#6d594e]">
          {formatSec(posMs)} / {formatSec(effectiveDurationMs)}
        </span>

        <div className={styles.scoreProgressTrack} aria-hidden="true">
          <div className={styles.scoreProgressFill} style={{ width: `${progressPct}%` }} />
        </div>

        <span className="hidden text-xs italic text-[#7f6c61] xl:inline">
          Abre el estudio para seguir las notas en vivo
        </span>
      </footer>
    </section>
  );
}
