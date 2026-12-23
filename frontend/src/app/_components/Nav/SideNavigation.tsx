"use client";

import Link from "next/link";
import { useRef } from "react";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import LibraryMusicOutlinedIcon from "@mui/icons-material/LibraryMusicOutlined";
import TheaterComedyOutlinedIcon from "@mui/icons-material/TheaterComedyOutlined";
import PeopleOutlineRoundedIcon from "@mui/icons-material/PeopleOutlineRounded";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";

const icons = [HomeOutlinedIcon, LibraryMusicOutlinedIcon, TheaterComedyOutlinedIcon, PeopleOutlineRoundedIcon, AutoAwesomeOutlinedIcon];

type SideNavigationProps = {
  links: { href: string; label: string; active: boolean }[];
  open: boolean;
  onToggle: () => void;
};

export default function SideNavigation({ links, open, onToggle }: SideNavigationProps) {
  const trigger = useRef<HTMLButtonElement>(null);

  function close() {
    onToggle();
    trigger.current?.focus();
  }

  return (
    <div className="ct-nav-compact lg:hidden">
      <button
        ref={trigger}
        type="button"
        aria-label={open ? "Cerrar navegación" : "Abrir navegación"}
        aria-expanded={open}
        aria-controls="side-navigation"
        onClick={onToggle}
        className="grid size-[44px] place-items-center rounded-full border border-[#ead8ca] bg-[#fff9f4]/90 text-[#89523e] shadow-sm transition hover:bg-[#f7ece4] hover:text-[#8d3f21]"
      >
        {open ? <CloseRoundedIcon fontSize="small" /> : <MenuRoundedIcon fontSize="small" />}
      </button>
      {open && (
        <div id="side-navigation" className="ct-panel absolute right-0 mt-[12px] w-[min(19rem,calc(100vw-32px))] rounded-2xl border border-[#e9ddd4] bg-[#fffcf9] p-3 shadow-[0_20px_65px_rgba(65,40,28,0.16)]">
          <div className="flex items-center justify-between pb-2 pl-3">
            <span className="font-serif text-xl text-[#32231e]">Explorar</span>
            <button type="button" onClick={close} aria-label="Cerrar panel" className="grid size-[44px] place-items-center rounded-full text-[#80695e] hover:bg-[#f7eee8]">
              <CloseRoundedIcon fontSize="small" />
            </button>
          </div>
          <div className="space-y-1 border-y border-[#efe3db] py-3">
            {links.map(({ href, label, active }, index) => {
              const Icon = icons[index];
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={close}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${active ? "bg-[#f6eae2] text-[#843b20]" : "text-[#68564e] hover:bg-[#faf2ed] hover:text-[#843b20]"}`}
                >
                  <Icon fontSize="small" />
                  <span className="flex-1">{label}</span>
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-[#a55432]" />}
                </Link>
              );
            })}
          </div>
          <Link href="/laboratorio-partituras" onClick={close} className="mt-2 flex min-h-11 items-center justify-between rounded-xl px-3 text-sm font-semibold text-[#8d3f21] hover:bg-[#f7eee8]">
            Compartir una creación <ArrowForwardRoundedIcon fontSize="small" />
          </Link>
        </div>
      )}
    </div>
  );
}
