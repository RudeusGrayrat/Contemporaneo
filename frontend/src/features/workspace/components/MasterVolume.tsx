"use client";

import VolumeOffRoundedIcon from "@mui/icons-material/VolumeOffRounded";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import Tooltip from "@mui/material/Tooltip";
import { useEffect, useId, useRef, useState } from "react";
import { MAX_MASTER_VOLUME } from "../player/AlphaTabPlayerController";

export default function MasterVolume({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const descriptionId = useId();
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  function showOnTouch() {
    if (timer.current) clearTimeout(timer.current);
    setOpen(true);
    timer.current = setTimeout(() => setOpen(false), 4200);
  }
  const percent = Math.round(value * 100);
  const boosted = percent > 100;
  const hint = "Por defecto, 100 %. Puedes subirlo hasta el 150 %. Los pasajes fuertes podrían distorsionarse.";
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
