"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import LibraryMusicOutlinedIcon from "@mui/icons-material/LibraryMusicOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import PersonAddAltOutlinedIcon from "@mui/icons-material/PersonAddAltOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import { authNavigation, publicNavigation } from "@/config/navigation";

type SessionUser = {
  id: string;
  displayName: string;
  email: string;
  username: string;
  roles: string[];
};

function isActiveRoute(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/" || pathname === "/public";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isAuthPage = pathname === "/login" || pathname === "/registro";
  const isAdmin = user?.roles.includes("admin") ?? false;
  const isCreator = user?.roles.includes("creator") ?? false;

  useEffect(() => {
    let isMounted = true;

    async function loadSession() {
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        if (!response.ok) {
          if (isMounted) setUser(null);
          return;
        }

        const data = await response.json();
        if (isMounted) setUser(data.user ?? null);
      } catch {
        if (isMounted) setUser(null);
      } finally {
        if (isMounted) setIsLoadingSession(false);
      }
    }

    loadSession();
    return () => {
      isMounted = false;
    };
  }, [pathname]);

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setIsMenuOpen(false);
    router.push("/");
    router.refresh();
  }

  if (isAuthPage) return null;

  return (
    <header className="absolute left-0 right-0 top-0 z-20">
      <nav className="mx-auto flex h-24 max-w-7xl items-center justify-between px-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3" aria-label="Ir al inicio">
          <span className="grid h-12 w-12 place-items-center rounded-full border border-[#a75b38]/20 bg-white/50 text-5xl font-serif leading-none text-[#8d3f21] shadow-sm">
            C
          </span>
          <span className="font-serif text-2xl font-semibold tracking-tight text-[#201816]">
            Contemporaneo
          </span>
        </Link>

        <div className="hidden items-center gap-9 rounded-full px-6 py-3 text-sm font-semibold text-[#201816] backdrop-blur md:flex">
          {publicNavigation.map((item) => {
            const isActive = isActiveRoute(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative transition hover:text-[#8d3f21] ${
                  isActive
                    ? "after:absolute after:-bottom-3 after:left-0 after:h-px after:w-full after:bg-[#8d3f21]"
                    : ""
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          {isLoadingSession ? (
            <div className="h-12 w-36 animate-pulse rounded-xl bg-white/60" aria-label="Cargando sesion" />
          ) : user ? (
            <>
              <button
                className="relative grid h-12 w-12 place-items-center rounded-xl border border-[#ead8ca] bg-white/70 text-[#8d3f21] shadow-sm transition hover:border-[#c89278] hover:bg-white"
                aria-label="Notificaciones"
                type="button"
              >
                <NotificationsNoneOutlinedIcon fontSize="small" />
                <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-[#8d3f21]" />
              </button>

              <div className="relative" ref={menuRef}>
                <button
                  className="inline-flex items-center gap-2 rounded-xl border border-[#ead8ca] bg-white/80 px-4 py-3 text-sm font-semibold text-[#201816] shadow-sm transition hover:border-[#c89278] hover:bg-white"
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={isMenuOpen}
                  onClick={() => setIsMenuOpen((current) => !current)}
                >
                  <AccountCircleOutlinedIcon className="text-[#8d3f21]" fontSize="small" />
                  <span className="hidden max-w-32 truncate sm:inline">{user.displayName}</span>
                </button>

                {isMenuOpen ? (
                  <div className="absolute right-0 mt-3 w-72 overflow-hidden rounded-2xl border border-[#ead8ca] bg-white shadow-2xl shadow-[#8d3f21]/15" role="menu">
                    <div className="border-b border-[#ead8ca] bg-[#fff9f4] px-5 py-4">
                      <strong className="block text-sm text-[#201816]">{user.displayName}</strong>
                      <span className="mt-1 block truncate text-xs text-[#5f514c]">{user.email}</span>
                      <span className="mt-2 inline-flex rounded-full bg-[#f7ece4] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8d3f21]">
                        {isAdmin ? "Admin" : "Usuario"}
                      </span>
                    </div>

                    <div className="p-2 text-sm font-semibold text-[#201816]">
                      <Link
                        className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#fff4ec]"
                        href={authNavigation.account}
                        onClick={() => setIsMenuOpen(false)}
                        role="menuitem"
                      >
                        <AccountCircleOutlinedIcon fontSize="small" className="text-[#8d3f21]" />
                        Mi cuenta
                      </Link>
                      <Link
                        className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#fff4ec]"
                        href="/mi-cuenta#configuracion"
                        onClick={() => setIsMenuOpen(false)}
                        role="menuitem"
                      >
                        <SettingsOutlinedIcon fontSize="small" className="text-[#8d3f21]" />
                        Configuracion
                      </Link>
                      {isCreator || isAdmin ? (
                        <Link
                          className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#fff4ec]"
                          href="/studio"
                          onClick={() => setIsMenuOpen(false)}
                          role="menuitem"
                        >
                          <LibraryMusicOutlinedIcon fontSize="small" className="text-[#8d3f21]" />
                          Creator Studio
                        </Link>
                      ) : null}
                      {isAdmin ? (
                        <Link
                          className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#fff4ec]"
                          href={authNavigation.admin}
                          onClick={() => setIsMenuOpen(false)}
                          role="menuitem"
                        >
                          <AdminPanelSettingsOutlinedIcon fontSize="small" className="text-[#8d3f21]" />
                          Panel admin
                        </Link>
                      ) : null}
                      <button
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[#9b2f20] transition hover:bg-red-50"
                        type="button"
                        onClick={logout}
                        role="menuitem"
                      >
                        <LogoutOutlinedIcon fontSize="small" />
                        Cerrar sesion
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <Link
                href={authNavigation.register}
                className="hidden items-center gap-2 rounded-xl border border-[#ead8ca] bg-white/75 px-5 py-4 text-sm font-semibold text-[#201816] shadow-sm transition hover:border-[#c89278] hover:bg-white sm:inline-flex"
              >
                <PersonAddAltOutlinedIcon fontSize="small" className="text-[#8d3f21]" />
                Registrarse
              </Link>
              <Link
                href={authNavigation.login}
                className="inline-flex items-center gap-2 rounded-xl bg-[#8d3f21] px-5 py-4 text-sm font-semibold text-white shadow-lg shadow-[#8d3f21]/20 transition hover:bg-[#733217]"
              >
                <PersonOutlineOutlinedIcon fontSize="small" />
                <span className="hidden sm:inline">Iniciar sesion</span>
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

