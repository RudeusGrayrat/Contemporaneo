"use client";

import type { AlphaTabApi } from "@coderline/alphatab";

const SOUND_FONT_URL =
  process.env.NEXT_PUBLIC_ALPHATAB_SOUNDFONT_URL?.trim() || "/soundfont/sonivox.sf3";
const PREVIEW_MAX_MS = 15_000;

export type PreviewAudioState = {
  slug: string | null;
  status: "idle" | "loading" | "playing" | "error";
  error: string | null;
};

type StateListener = (state: PreviewAudioState) => void;

class CatalogPreviewAudio {
  private api: AlphaTabApi | null = null;
  private host: HTMLDivElement | null = null;
  private stopTimer: number | null = null;
  private runId = 0;
  private state: PreviewAudioState = { slug: null, status: "idle", error: null };
  private listeners = new Set<StateListener>();

  subscribe(listener: StateListener) {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(next: PreviewAudioState) {
    this.state = next;
    this.listeners.forEach((listener) => listener(next));
  }

  stop() {
    this.runId += 1;
    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    try {
      this.api?.stop();
      this.api?.destroy();
    } catch {
      // Ignorar errores de limpieza en AudioWorklet ya desmontado
    }
    this.api = null;
    if (this.host) {
      this.host.remove();
      this.host = null;
    }
    if (this.state.status !== "idle") {
      this.emit({ slug: null, status: "idle", error: null });
    }
  }

  async toggle(slug: string) {
    if (this.state.slug === slug && (this.state.status === "loading" || this.state.status === "playing")) {
      this.stop();
      return;
    }

    this.stop();
    const myRun = this.runId;
    this.emit({ slug, status: "loading", error: null });

    try {
      const manifestRes = await fetch(`/api/playback/works/${encodeURIComponent(slug)}/manifest`, {
        cache: "no-store",
      });
      const manifest = await manifestRes.json().catch(() => null);
      if (myRun !== this.runId) return;
      const sourceUrl: string | undefined = manifest?.source?.url;
      if (!manifestRes.ok || !sourceUrl) {
        throw new Error(manifest?.message || manifest?.error || "Esta obra no tiene vista previa pública.");
      }

      const fileRes = await fetch(sourceUrl, { cache: "no-store" });
      if (myRun !== this.runId) return;
      if (!fileRes.ok) {
        throw new Error("No se pudo descargar la muestra de audio.");
      }
      const scoreBytes = new Uint8Array(await fileRes.arrayBuffer());
      if (myRun !== this.runId) return;

      const host = document.createElement("div");
      host.setAttribute("aria-hidden", "true");
      host.style.cssText =
        "position:fixed;width:1px;height:1px;left:-9999px;top:-9999px;overflow:hidden;pointer-events:none;";
      document.body.appendChild(host);
      this.host = host;

      const alphaTab = await import("@coderline/alphatab");
      if (myRun !== this.runId) {
        host.remove();
        this.host = null;
        return;
      }

      const api = new alphaTab.AlphaTabApi(host, {
        core: {
          fontDirectory: "/font/",
          useWorkers: true,
        },
        display: {
          layoutMode: alphaTab.LayoutMode.Page,
          scale: 0.5,
        },
        player: {
          playerMode: alphaTab.PlayerMode.EnabledSynthesizer,
          soundFont: SOUND_FONT_URL,
          enableCursor: false,
          enableAnimatedBeatCursor: false,
          enableElementHighlighting: false,
          enableUserInteraction: false,
        },
      });
      this.api = api;

      api.playerReady.on(() => {
        if (myRun !== this.runId) return;
        api.masterVolume = 0.9;
        api.timePosition = 0;
        if (api.play()) {
          this.emit({ slug, status: "playing", error: null });
          this.stopTimer = window.setTimeout(() => {
            if (myRun === this.runId) this.stop();
          }, PREVIEW_MAX_MS);
        }
      });

      api.playerFinished.on(() => {
        if (myRun === this.runId) this.stop();
      });

      api.error.on(() => {
        if (myRun !== this.runId) return;
        this.stop();
        this.emit({ slug, status: "error", error: "No se pudo reproducir la vista previa." });
      });

      if (!api.load(scoreBytes)) {
        throw new Error("Formato musical no compatible.");
      }
    } catch (caught) {
      if (myRun !== this.runId) return;
      this.stop();
      this.emit({
        slug,
        status: "error",
        error: caught instanceof Error ? caught.message : "No se pudo iniciar la vista previa.",
      });
    }
  }
}

export const catalogPreviewAudio = new CatalogPreviewAudio();
