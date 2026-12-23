"use client";

import VolumeOffRoundedIcon from "@mui/icons-material/VolumeOffRounded";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import Tooltip from "@mui/material/Tooltip";
import { useEffect, useId, useRef, useState } from "react";
import { MAX_MASTER_VOLUME } from "../player/AlphaTabPlayerController";

export default function MasterVolume({
  value,
  onChange,
  compact = false,
}: {
  value: number;
  onChange: (value: number) => void;
  compact?: boolean;
}) {
  const descriptionId = useId();
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAudibleVolume = useRef(value > 0 ? value : 1);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    if (value > 0) lastAudibleVolume.current = value;
  }, [value]);
  function showOnTouch() {
    if (timer.current) clearTimeout(timer.current);
    setOpen(true);
    timer.current = setTimeout(() => setOpen(false), 4200);
  }
  const percent = Math.round(value * 100);
  const boosted = percent > 100;
  const hint = "Por defecto, 100 %. Puedes subirlo hasta el 150 %. Los pasajes fuertes podrían distorsionarse.";
  if (compact) {
    return (
      <details name="workspace-playback-popover" className="relative inline-flex">
        <summary aria-label="Opciones de volumen" title="Opciones de volumen" className="grid h-10 w-10 place-items-center rounded-full border border-transparent bg-transparent text-[#f4ece8] transition hover:border-[#514744] hover:bg-[#302b2a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df8051]">
          {value === 0 ? <VolumeOffRoundedIcon fontSize="small" /> : <VolumeUpRoundedIcon fontSize="small" />}
        </summary>
        <div role="group" aria-label="Controles del volumen maestro" className="fixed bottom-full right-3 z-[60] mb-3 w-[min(18rem,calc(100vw-48px))] space-y-3 rounded-2xl border border-[#514744] bg-[#211d1d] p-3 text-[#f4ece8] shadow-[0_16px_42px_rgba(24,17,15,0.38)]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold">{boosted ? "Volumen amplificado" : "Volumen maestro"}</h3>
            <span className="text-xs font-bold tabular-nums">{percent}%</span>
          </div>
          <button type="button" aria-pressed={value === 0} aria-label={value === 0 ? "Activar sonido" : "Silenciar"} onClick={() => onChange(value === 0 ? lastAudibleVolume.current : 0)} className="flex min-h-9 w-full items-center gap-2 rounded-md border border-[#514744] bg-[#302b2a] px-2.5 text-xs font-semibold hover:border-[#b96845]">
            {value === 0 ? <VolumeOffRoundedIcon fontSize="small" /> : <VolumeUpRoundedIcon fontSize="small" />}
            {value === 0 ? "Activar sonido" : "Silenciar"}
          </button>
          <label className="block text-[10px] font-medium text-[#c1b3ac]">
            Volumen
            <input
              aria-label="Volumen maestro"
              aria-describedby={descriptionId}
              aria-valuetext={percent + " %" + (boosted ? ", amplificado" : "")}
              type="range"
              min={0}
              max={MAX_MASTER_VOLUME}
              step={0.05}
              value={value}
              onChange={(event) => onChange(Number(event.target.value))}
              className="mt-1 h-5 w-full accent-[#df8051]"
            />
          </label>
          <span id={descriptionId} className="sr-only">{hint}</span>
        </div>
      </details>
    );
  }

  return (
    <Tooltip
      placement="top"
      arrow
      describeChild
      enterDelay={150}
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      disableTouchListener
      title={
        <div>
          <strong className="mb-1 block text-sm text-[#ffdec4]">
            {boosted ? "Volumen amplificado" : "Volumen maestro"} · {percent} %
          </strong>
          {hint}
        </div>
      }
      componentsProps={{
        popper: { modifiers: [{ name: "preventOverflow", options: { padding: 12 } }] },
        tooltip: {
          sx: {
            maxWidth: "min(264px, calc(100vw - 32px))",
            bgcolor: "#39251d", color: "#fff8ef", borderRadius: "12px",
            padding: "12px 15px", fontFamily: "inherit", fontSize: 13, fontWeight: 400,
            lineHeight: 1.5, boxShadow: "0 6px 20px #44231330",
          },
        },
        arrow: { sx: { color: "#39251d" } },
      }}
    >
      <div
        className="inline-flex h-10 shrink-0 items-center gap-2 text-[#79513c]"
        onTouchStart={showOnTouch}
        onTouchEnd={showOnTouch}
      >
        {value === 0 ? <VolumeOffRoundedIcon fontSize="small" /> : <VolumeUpRoundedIcon fontSize="small" />}
        <div className="relative flex w-[clamp(76px,21vw,100px)] items-center">
          <input
            aria-label="Volumen maestro"
            aria-describedby={descriptionId}
            aria-valuetext={percent + " %" + (boosted ? ", amplificado" : "")}
            type="range"
            min={0}
            max={MAX_MASTER_VOLUME}
            step={0.05}
            value={value}
            onChange={(event) => onChange(Number(event.target.value))}
            className="h-9 w-full cursor-pointer accent-[#9a4525] focus-visible:outline-[#9a4525]"
          />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-1 left-[calc(66.667%-3px)] h-1 w-0.5 rounded-full bg-[#996244]" />
        </div>
        <span aria-hidden="true" className={"w-[52px] rounded-lg py-1 text-center text-xs font-bold tabular-nums " +
          (boosted ? "bg-[#913b1d] text-white" : "bg-[#f6ebe3] text-[#7e341b]")}>
          {percent} %
        </span>
        <span id={descriptionId} className="sr-only">{hint}</span>
      </div>
    </Tooltip>
  );
}
