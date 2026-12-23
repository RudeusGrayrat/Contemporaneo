"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import HelpOutlineOutlinedIcon from "@mui/icons-material/HelpOutlineOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import LibraryMusicOutlinedIcon from "@mui/icons-material/LibraryMusicOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import PublicRoundedIcon from "@mui/icons-material/PublicRounded";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import { authNavigation, publicNavigation } from "@/config/navigation";
import SideNavigation from "./SideNavigation";
import BrandLogo from "../Brand/BrandLogo";

type SessionUser = {
  isOwner?:boolean;
  id: string;
  displayName: string;
  email: string;
  username: string;
  roles: string[];
};

type UserNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
};

type Panel = "side-navigation" | "alerts-panel" | "account-menu";

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const navRef = useRef<HTMLElement>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [panel, setPanel] = useState<Panel | null>(null);
  const isMenuOpen = panel === "account-menu";
  const isNotifOpen = panel === "alerts-panel";
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const isAuthPage = pathname === "/login" || pathname === "/registro" || pathname === "/acceso";
  const isAdmin = user?.roles.includes("admin") ?? false;
  const isCreator = user?.roles.includes("creator") ?? false;
  const isMember = user?.roles.includes("member") ?? false;

  function togglePanel(next: Panel) {
    setPanel((current) => current === next ? null : next);
  }

  function closePanel() {
    setPanel(null);
  }

  const links = publicNavigation.map(({ href, label }) => ({
    href,
    label: label === "Pricing" ? "Planes" : label,
    active: href === "/" ? pathname === "/" || pathname === "/public" : pathname === href || pathname.startsWith(`${href}/`),
  }));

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
        if (isMounted) {
          setUser(data.user ?? null);
          if (data.user) {
            fetch("/api/notifications", { cache: "no-store" })
              .then((r) => (r.ok ? r.json() : null))
              .then((payload) => {
                if (isMounted && payload) {
                  setNotifications(payload.notifications ?? []);
                  setUnreadCount(payload.unreadCount ?? 0);
                }
              })
              .catch(() => {});
          } else {
            setNotifications([]);
            setUnreadCount(0);
          }
        }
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
    if (!panel) return;
    const trigger = navRef.current?.querySelector<HTMLButtonElement>(`[aria-controls="${panel}"]`);

    function closeOutside(event: Event) {
      if (!trigger?.parentElement?.contains(event.target as Node)) closePanel();
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closePanel();
        trigger?.focus();
      }
    }

    function switchToDesktop() {
      if (trigger && !trigger.getClientRects().length) {
        closePanel();
        const nav = navRef.current;
        const active = nav?.querySelector<HTMLAnchorElement>(".ct-nav-link[aria-current]");
        (active ?? nav?.querySelector<HTMLAnchorElement>(".ct-nav-link"))?.focus();
      }
    }

    const observer = new ResizeObserver(switchToDesktop);
    if (panel === "side-navigation" && trigger) observer.observe(trigger);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      observer.disconnect();
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [panel]);

  async function markAllNotificationsRead() {
    await fetch("/api/notifications", { method: "PATCH" }).catch(() => {});
    setUnreadCount(0);
    setNotifications((current) =>
      current.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })),
    );
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    closePanel();
    router.push("/");
    router.refresh();
  }

  if (isAuthPage || pathname.startsWith("/workspace/")) return null;

  return (
    <header className="ct-header absolute inset-x-0 top-0 z-30 border-b border-[#e4d7cc]/80 bg-[#fff9f4]">
      <nav ref={navRef} aria-label="Principal" className="mx-auto grid h-[64px] max-w-7xl grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-[8px] px-[16px] sm:px-[24px] lg:flex lg:h-[80px] lg:justify-between lg:gap-[12px] lg:px-[40px]">
        <div className="relative col-start-1 row-start-1 lg:order-3 lg:ml-auto">
          <SideNavigation links={links} open={panel === "side-navigation"} onToggle={() => togglePanel("side-navigation")} />
        </div>
        <Link href="/" className="col-start-2 row-start-1 flex min-h-[44px] min-w-0 items-center justify-self-center lg:order-1 lg:col-auto lg:justify-self-start" aria-label="Contemporáneo, ir al inicio">
          <BrandLogo />
        </Link>

        <div className="ct-nav-links col-start-2 row-start-1 hidden items-center gap-8 justify-self-center py-3 text-sm font-semibold text-[#201816] lg:order-2 lg:mx-auto lg:flex lg:col-auto lg:justify-self-auto">
          {links.map(({ href, label, active }) => (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className="ct-nav-link">
              {label}
            </Link>
          ))}
        </div>

        <div className="relative col-start-3 row-start-1 flex shrink-0 items-center justify-self-end gap-[6px] sm:gap-[12px] lg:order-3 lg:col-auto lg:justify-self-auto">
          {!isLoadingSession && user ? (
            <div>
              <button
                type="button"
                aria-label={unreadCount ? `Notificaciones, ${unreadCount} sin leer` : "Notificaciones"}
                aria-expanded={isNotifOpen}
                aria-controls="alerts-panel"
                title="Notificaciones"
                onClick={() => togglePanel("alerts-panel")}
                className="relative grid size-[44px] place-items-center rounded-full border border-[#d8b8a5] bg-[#fff9f4]/90 text-[#8d3f21] shadow-sm transition hover:border-[#a75b38] hover:bg-[#f7ece4]"
              >
                <NotificationsNoneRoundedIcon fontSize="small" />
                {unreadCount > 0 ? (
                  <span className="absolute -right-0.5 -top-0.5 grid h-[20px] min-w-[20px] place-items-center rounded-full bg-[#8d3f21] px-[4px] text-[10px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                ) : null}
              </button>

              {isNotifOpen ? (
                <div id="alerts-panel" role="region" aria-label="Notificaciones" tabIndex={0} className="ct-panel absolute right-0 mt-[12px] w-[min(22rem,calc(100vw-32px))] rounded-2xl border border-[#ead8ca] bg-white shadow-2xl shadow-[#8d3f21]/15">
                  <div className="flex items-center justify-between border-b border-[#ead8ca] bg-[#fff9f4] px-4 py-3">
                    <strong className="font-serif text-base text-[#201816]">Notificaciones</strong>
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => void markAllNotificationsRead()}
                        className="min-h-11 text-xs font-bold text-[#8d3f21] hover:underline"
                      >
                        Marcar leídas
                      </button>
                    ) : null}
                  </div>
                  <div className="divide-y divide-[#f1e5dc]">
                    {notifications.length ? (
                      notifications.map((item) => (
                        <article key={item.id} className={"px-4 py-3 text-xs " + (item.readAt ? "bg-white" : "bg-[#fff8f3]")}>
                          <div className="flex items-start justify-between gap-2">
                            <strong className="text-[#201816]">{item.title}</strong>
                            {!item.readAt ? <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#8d3f21]" /> : null}
                          </div>
                          <p className="mt-1 leading-5 text-[#5f514c]">{item.body}</p>
                        </article>
                      ))
                    ) : (
                      <p className="px-4 py-6 text-center text-xs text-[#6f5e56]">No tienes notificaciones pendientes.</p>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          <div>
              <button
                className="grid size-[44px] place-items-center rounded-full border border-[#d8b8a5] bg-[#fff9f4]/90 text-[#8d3f21] shadow-sm transition hover:border-[#a75b38] hover:bg-[#f7ece4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8d3f21] disabled:cursor-wait"
                type="button"
                aria-label={isLoadingSession ? "Cargando cuenta" : user ? `Abrir menú de cuenta de ${user.displayName}` : "Iniciar sesión o crear una cuenta"}
                title={isLoadingSession ? "Cargando cuenta" : user ? user.displayName : "Mi cuenta"}
                disabled={isLoadingSession}
                aria-expanded={isMenuOpen}
                aria-controls="account-menu"
                onClick={() => togglePanel("account-menu")}
              >
                {user && !isLoadingSession?<span className="text-[min(0.875rem,18px)] font-bold">{user.displayName.split(/\s+/).slice(0,2).map(s=>s[0]).join("").toUpperCase()}</span>:<PersonOutlineOutlinedIcon fontSize="small" />}
              </button>

              {isMenuOpen && !isLoadingSession ? (
                <div id="account-menu" className="ct-panel absolute right-0 mt-[12px] w-[min(19rem,calc(100vw-32px))] rounded-2xl border border-[#ead8ca] bg-white shadow-2xl shadow-[#8d3f21]/15">
                  {user ? (
                    <>
                      <div className="border-b border-[#ead8ca] bg-[#fff9f4] px-5 py-4">
                        <strong className="block text-sm text-[#201816]">{user.displayName}</strong>
                        <span className="mt-1 block truncate text-xs text-[#5f514c]">{user.email}</span>
                        <span className="mt-2 inline-flex rounded-full bg-[#f7ece4] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8d3f21]">
                          {user.isOwner?"Propietario":isAdmin ? "Admin" : isCreator ? "Creador" : isMember ? "Miembro" : "Usuario"}
                        </span>
                      </div>

                      <div className="p-2 text-sm font-semibold text-[#201816]">
                        <Link
                          className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#fff4ec]"
                          href={authNavigation.account}
                          onClick={closePanel}
                        >
                          <AccountCircleOutlinedIcon fontSize="small" className="text-[#8d3f21]" />
                          Mi cuenta
                        </Link>
                        <Link
                          className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#fff4ec]"
                          href={`/perfil/${user.username}`}
                          onClick={closePanel}
                        >
                          <PublicRoundedIcon fontSize="small" className="text-[#8d3f21]" />
                          Perfil público
                        </Link>
                        <Link
                          className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#fff4ec]"
                          href="/mi-cuenta#configuracion"
                          onClick={closePanel}
                        >
                          <SettingsOutlinedIcon fontSize="small" className="text-[#8d3f21]" />
                          Configuración
                        </Link>
                        <Link href="/laboratorio-partituras" onClick={closePanel}
                          className="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-[#fff4ec]">
                          <LibraryMusicOutlinedIcon fontSize="small" className="text-[#8d3f21]" />
                          Compartir creación
                        </Link>
                        {isCreator || isAdmin ? (
                          <Link
                            className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#fff4ec]"
                            href="/studio"
                            onClick={closePanel}
                          >
                            <LibraryMusicOutlinedIcon fontSize="small" className="text-[#8d3f21]" />
                            Creator Studio
                          </Link>
                        ) : null}
                        {user?.isOwner && <Link onClick={closePanel} href="/superadmin" className="block rounded-xl bg-[#f9ece2] px-4 py-3 text-sm font-bold text-[#8d3f21]">Superadmin</Link>}
                        {isAdmin ? (
                          <Link
                            className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#fff4ec]"
                            href={authNavigation.admin}
                            onClick={closePanel}
                          >
                            <AdminPanelSettingsOutlinedIcon fontSize="small" className="text-[#8d3f21]" />
                            Panel admin
                          </Link>
                        ) : null}
                        <Link
                          className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-[#fff4ec]"
                          href="/comunidad"
                          onClick={closePanel}
                        >
                          <HelpOutlineOutlinedIcon fontSize="small" className="text-[#8d3f21]" />
                          Ayuda y comunidad
                        </Link>
                        <button
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[#9b2f20] transition hover:bg-red-50"
                          type="button"
                          onClick={logout}
                        >
                          <LogoutOutlinedIcon fontSize="small" />
                          Cerrar sesión
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="border-b border-[#ead8ca] bg-[#fff9f4] px-5 py-4">
                      <strong className="block font-serif text-lg text-[#201816]">Tu espacio musical</strong>
                      <p className="mt-1 text-sm leading-5 text-[#5f514c]">Inicia sesión o crea una cuenta para guardar tus obras y continuar donde lo dejaste.</p>
                      <div className="mt-4 grid gap-2">
                        <Link
                          href={authNavigation.login}
                          onClick={closePanel}
                          className="flex items-center justify-center gap-2 rounded-xl bg-[#8d3f21] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#733217]"
                        >
                          <PersonOutlineOutlinedIcon fontSize="small" />
                          Iniciar sesión
                        </Link>
                        <Link
                          href={authNavigation.register}
                          onClick={closePanel}
                          className="flex items-center justify-center rounded-xl border border-[#ead8ca] bg-white px-4 py-3 text-sm font-bold text-[#713b25] transition hover:bg-[#fff4ec]"
                        >
                          Crear cuenta
                        </Link>
                        <Link href="/laboratorio-partituras" onClick={closePanel}
                          className="flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-[#8d3f21] hover:bg-[#f7ece4]">
                          <LibraryMusicOutlinedIcon fontSize="small" /> Compartir creación
                        </Link>
                        <Link
                          href="/comunidad"
                          onClick={closePanel}
                          className="flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-[#7a6255] transition hover:bg-[#f7ece4]"
                        >
                          <MenuBookOutlinedIcon fontSize="small" />
                          Ayuda y comunidad
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
          </div>
        </div>
      </nav>
    </header>
  );
}

