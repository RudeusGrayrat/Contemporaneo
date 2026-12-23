"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlphaTabPlayerController,
  initialPlayerSnapshot,
  type PlayerSnapshot,
} from "./AlphaTabPlayerController";

export function useAlphaTabPlayer(sourceUrl: string, title: string, composer: string) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<AlphaTabPlayerController | null>(null);
  const [snapshot, setSnapshot] = useState<PlayerSnapshot>(initialPlayerSnapshot);

  useEffect(() => {
    const container = containerRef.current;
    const scrollElement = scrollRef.current;
    if (!container || !scrollElement) return;

    const controller = new AlphaTabPlayerController();
    controllerRef.current = controller;
    const unsubscribe = controller.subscribe(setSnapshot);
    void controller.mount(container, scrollElement, sourceUrl, { title, composer });

    return () => {
      unsubscribe();
      controller.destroy();
      controllerRef.current = null;
    };
  }, [sourceUrl, title, composer]);

  const setGuideMix = useCallback((indices: number[] | null) => controllerRef.current?.setGuideMix(indices), []);

  return {
    containerRef,
    scrollRef,
    snapshot,
    actions: {
      setGuideMix,
      playPause: () => controllerRef.current?.playPause(),
      stop: () => controllerRef.current?.stop(),
      restart: () => controllerRef.current?.restart(),
      seek: (positionMs: number) => controllerRef.current?.seek(positionMs),
      seekToTick: (tick: number) => controllerRef.current?.seekToTick(tick),
      setPlaybackSpeed: (speed: number) => controllerRef.current?.setPlaybackSpeed(speed),
      toggleLooping: () => controllerRef.current?.toggleLooping(),
      applyLoopRange: (startTick: number, endTick: number) => controllerRef.current?.applyLoopRange(startTick, endTick),
      clearLoopRange: () => controllerRef.current?.clearLoopRange(),
      toggleMetronome: () => controllerRef.current?.toggleMetronome(),
      setMetronomeVolume: (volume: number) => controllerRef.current?.setMetronomeVolume(volume),
      toggleCountIn: () => controllerRef.current?.toggleCountIn(),
      setZoom: (zoom: number) => controllerRef.current?.setZoom(zoom),
      setMasterVolume: (volume: number) => controllerRef.current?.setMasterVolume(volume),
      setTrackVolume: (index: number, volume: number) => controllerRef.current?.setTrackVolume(index, volume),
      setTrackVisible: (index: number, visible: boolean) => controllerRef.current?.setTrackVisible(index, visible),
      showOnlyTrack: (index: number) => controllerRef.current?.showOnlyTrack(index),
      showAllTracks: () => controllerRef.current?.showAllTracks(),
      setListeningMode: (mode: "all" | "visible" | "custom") => controllerRef.current?.setListeningMode(mode),
      setNotationMode: (mode: "score" | "tab" | "score-tab") => controllerRef.current?.setNotationMode(mode),
      setLayoutMode: (mode: "page" | "continuous") => controllerRef.current?.setLayoutMode(mode),
      setTranspose: (semitones: number) => controllerRef.current?.setTranspose(semitones),
      toggleTrackMute: (index: number) => controllerRef.current?.toggleTrackMute(index),
      toggleTrackSolo: (index: number) => controllerRef.current?.toggleTrackSolo(index),
    },
  };
}
