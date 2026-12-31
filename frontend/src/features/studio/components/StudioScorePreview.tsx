"use client";

import { useEffect, useRef, useState } from "react";
import type { AlphaTabApi } from "@coderline/alphatab";
import styles from "./studio.module.css";

export default function StudioScorePreview({
  xml,
  title,
}: {
  xml: string;
  title: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !xml) return;

    let cancelled = false;
    let api: AlphaTabApi | null = null;
    setPhase("loading");

    (async () => {
      try {
        const alphaTab = await import("@coderline/alphatab");
        if (cancelled) return;
        container.innerHTML = "";
        api = new alphaTab.AlphaTabApi(container, {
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
            scale: 0.72,
            barsPerRow: 2,
            padding: [10, 12, 12, 12],
          },
          player: {
            playerMode: alphaTab.PlayerMode.Disabled,
          },
        });

        api.renderFinished.on(() => {
          if (!cancelled) setPhase("ready");
        });
        api.error.on(() => {
          if (!cancelled) setPhase("error");
        });

        const bytes = new TextEncoder().encode(xml);
        api.load(bytes);
      } catch {
        if (!cancelled) setPhase("error");
      }
    })();

    return () => {
      cancelled = true;
      try {
        api?.destroy();
      } catch {
        // Ignorar errores al desmontar worker
      }
      if (container) container.innerHTML = "";
    };
  }, [xml]);

  return (
    <div className={styles.previewBox}>
      <p className={styles.previewCaption}>Vista previa (Primeros 2 compases)</p>
      <div className={styles.previewInner}>
        {title ? <p className={styles.previewTitle}>{title}</p> : null}
        {phase === "loading" ? (
          <div className={styles.previewFallback}>Renderizando partitura…</div>
        ) : null}
        {phase === "error" ? (
          <div className={styles.previewFallback}>
            No se pudo previsualizar aquí, pero el archivo se analizará al subirlo.
          </div>
        ) : null}
        <div
          ref={containerRef}
          className={phase === "ready" ? "opacity-100 transition-opacity" : "opacity-0 h-0 overflow-hidden"}
        />
      </div>
    </div>
  );
}
