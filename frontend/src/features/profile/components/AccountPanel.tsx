"use client";

import BookmarkBorderRoundedIcon from "@mui/icons-material/BookmarkBorderRounded";
import LaunchRoundedIcon from "@mui/icons-material/LaunchRounded";
import LibraryMusicOutlinedIcon from "@mui/icons-material/LibraryMusicOutlined";
import PublicRoundedIcon from "@mui/icons-material/PublicRounded";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState, useSyncExternalStore } from "react";
import AccessSettings from "./AccessSettings";
import styles from "./account.module.css";

type User = {
  displayName: string;
  email: string;
  username: string;
  roles: string[];
  subscriptionTier?: string;
  creatorStatus?: string;
  experienceLevel?: "beginner" | "student" | "professional";
  createdAt: string;
};

type ProfileForm = {
  headline: string;
  bio: string;
  location: string;
  websiteUrl: string;
  youtube: string;
  instagram: string;
  spotify: string;
  experienceLevel: "beginner" | "student" | "professional";
};

type AccountTab = "profile" | "favorites" | "creator" | "security";

const roleLabels: Record<string, string> = {
  user: "Usuario",
  member: "Miembro",
  creator: "Creador",
  admin: "Administrador",
};

const planLabels: Record<string, string> = {
  free: "Gratis",
  plus: "Plus",
  pro: "Pro",
};

function readHash(): string {
  return typeof window === "undefined" ? "" : window.location.hash.toLowerCase();
}

function subscribeHash(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function tabFromHash(hash: string): AccountTab {
  if (hash === "#creadores" || hash === "#creador") return "creator";
  if (hash === "#favoritos") return "favorites";
  if (hash === "#acceso" || hash === "#seguridad") return "security";
  return "profile";
}

export default function AccountPanel() {
  const router = useRouter();
  const currentHash = useSyncExternalStore(subscribeHash, readHash, () => "");
  const [selectedTab, setSelectedTab] = useState<AccountTab | null>(null);
  const activeTab = selectedTab ?? tabFromHash(currentHash);
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");
  const [preferredMode, setPreferredMode] = useState("easy");
  const [profile, setProfile] = useState<ProfileForm>({
    headline: "",
    bio: "",
    location: "",
    websiteUrl: "",
    youtube: "",
    instagram: "",
    spotify: "",
    experienceLevel: "beginner",
  });
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [applyingCreator, setApplyingCreator] = useState(false);
  const [creatorMessage, setCreatorMessage] = useState("");
  const [favorites, setFavorites] = useState<
    Array<{ id: string; slug: string; title: string; composer: string }>
  >([]);
  const [favoritesError, setFavoritesError] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Sesión inválida.");
        setUser(data.user);
        setPreferredMode(
          document.cookie.match(/(?:^|;\s*)contemporaneo_player_mode=(easy|pro)/)?.[1] ||
            (data.user?.experienceLevel === "professional" ? "pro" : "easy"),
        );
        if (data.user?.experienceLevel) {
          setProfile((prev) => ({ ...prev, experienceLevel: data.user.experienceLevel }));
        }
      })
      .catch((caughtError) => setError(caughtError.message));

    fetch("/api/profile")
      .then(async (response) => {
        if (!response.ok) throw new Error("No se pudo cargar el perfil.");
        const data = await response.json();
        const links = (data.profile?.socialLinks ?? {}) as Record<string, string>;
        setProfile((current) => ({
          headline: data.profile?.headline || "",
          bio: data.profile?.bio || "",
          location: data.profile?.location || "",
          websiteUrl: data.profile?.websiteUrl || "",
          youtube: links.youtube || "",
          instagram: links.instagram || "",
          spotify: links.spotify || "",
          experienceLevel: current.experienceLevel,
        }));
      })
      .catch((caughtError) => setError(caughtError.message));

    fetch("/api/favorites")
      .then(async (response) => {
        if (!response.ok) throw new Error("No se pudieron cargar tus favoritos.");
        const data = await response.json();
        setFavorites(data.works);
      })
      .catch((caughtError) => setFavoritesError(caughtError.message));
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline: profile.headline,
          bio: profile.bio,
          location: profile.location,
          websiteUrl: profile.websiteUrl,
          experienceLevel: profile.experienceLevel,
          socialLinks: {
            youtube: profile.youtube,
            instagram: profile.instagram,
            spotify: profile.spotify,
          },
        }),
      });
      if (!response.ok) throw new Error("No se pudo guardar el perfil.");

      document.cookie = `contemporaneo_player_mode=${preferredMode}; path=/; max-age=31536000; samesite=lax`;
      setMessage("Perfil y modo de reproductor actualizados correctamente.");
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "No se pudo guardar el perfil.");
    } finally {
      setSaving(false);
    }
  }

  async function applyForCreator() {
    setApplyingCreator(true);
    setCreatorMessage("");
    try {
      const response = await fetch("/api/creators/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayAlias: user?.displayName }),
      });
      const payload = await response.json();
      if (!response.ok)
        throw new Error(payload.message || payload.error || "No se pudo enviar la solicitud.");
      if (payload.user) setUser(payload.user);
      setCreatorMessage("Solicitud registrada. Un administrador revisará tu acceso a Creator Studio.");
    } catch (caught) {
      setCreatorMessage(caught instanceof Error ? caught.message : "No se pudo enviar la solicitud.");
    } finally {
      setApplyingCreator(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  if (error) {
    return (
      <div className={styles.root}>
        <p className={styles.statusError}>{error}</p>
      </div>
    );
  }

  if (!user) {
    return <p className="text-sm text-[#6b584d]">Cargando tu espacio personal…</p>;
  }

  const isCreator = user.roles.includes("creator") || user.roles.includes("admin");
  const isPendingCreator = user.creatorStatus === "pending";

  const tabs: Array<{ id: AccountTab; label: string; count?: number }> = [
    { id: "profile", label: "Perfil musical" },
    { id: "favorites", label: "Atril de favoritos", count: favorites.length || undefined },
    { id: "creator", label: "Creador y estudio" },
    { id: "security", label: "Acceso y seguridad" },
  ];

  return (
    <div className={styles.root}>
      <section className={styles.headerCard}>
        <div className={styles.headerTop}>
          <div className={styles.identityRow}>
            <div className={styles.monogram}>{user.displayName.slice(0, 1).toUpperCase()}</div>
            <div className="min-w-0">
              <p className={styles.eyebrow}>Mi cuenta</p>
              <h1 className={styles.displayName}>{user.displayName}</h1>
              <p className={styles.accountMeta}>
                @{user.username} · {user.email}
              </p>
            </div>
          </div>

          <div className={styles.headerActions}>
            <Link href={`/perfil/${user.username}`} className={styles.outlineBtn}>
              <PublicRoundedIcon sx={{ fontSize: 16 }} />
              Ver perfil público ↗
            </Link>
            <button type="button" onClick={logout} className={styles.outlineBtn}>
              Cerrar sesión
            </button>
          </div>
        </div>

        <div className={styles.badgesRow}>
          <div className={styles.badgesGroup}>
            {user.roles.map((role) => (
              <span key={role} className={styles.roleBadge}>
                {roleLabels[role] ?? role}
              </span>
            ))}
            <span className={styles.planBadge}>
              Plan: {planLabels[user.subscriptionTier || "free"] ?? (user.subscriptionTier || "Gratis")}
            </span>
          </div>
          <span className={styles.memberSince}>
            Miembro desde{" "}
            {new Date(user.createdAt).toLocaleDateString("es-ES", {
              year: "numeric",
              month: "long",
            })}
          </span>
        </div>
      </section>

      <div role="tablist" aria-label="Secciones de mi cuenta" className={styles.tabsBar}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedTab(tab.id)}
              className={`${styles.tabBtn} ${isActive ? styles.tabBtnActive : ""}`}
            >
              <span>{tab.label}</span>
              {tab.count ? <span className={styles.tabCount}>{tab.count}</span> : null}
            </button>
          );
        })}
      </div>

      {activeTab === "profile" ? (
        <section id="configuracion" className={styles.panel} role="tabpanel">
          <p className={styles.eyebrow}>Identidad pública</p>
          <h2 className={styles.panelHeading}>Tu perfil musical</h2>
          <p className={styles.panelSub}>
            Configura cómo apareces ante la comunidad y qué vista prefieres al abrir el estudio.
          </p>

          <form onSubmit={saveProfile} className={styles.formGrid}>
            <div className={styles.formGrid2}>
              <label className={styles.fieldLabel}>
                Vista inicial en este dispositivo
                <select
                  value={preferredMode}
                  onChange={(e) => setPreferredMode(e.target.value)}
                  className={styles.select}
                >
                  <option value="easy">Instrumentos</option>
                  <option value="pro">Partitura</option>
                </select>
              </label>

              <label className={styles.fieldLabel}>
                Perfil musical
                <select
                  value={profile.experienceLevel}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      experienceLevel: e.target.value as "beginner" | "student" | "professional",
                    })
                  }
                  className={styles.select}
                >
                  <option value="beginner">Aficionado</option>
                  <option value="student">Estudiante</option>
                  <option value="professional">Intérprete o docente</option>
                </select>
              </label>
            </div>

            <div className={styles.formGrid2}>
              <label className={styles.fieldLabel}>
                Especialidad / titular
                <input
                  value={profile.headline}
                  maxLength={100}
                  placeholder="Ej. Violonchelista · Música de cámara"
                  onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                  className={styles.input}
                />
              </label>
              <label className={styles.fieldLabel}>
                Ciudad / país
                <input
                  value={profile.location}
                  maxLength={100}
                  placeholder="Ej. Lima / Madrid"
                  onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                  className={styles.input}
                />
              </label>
            </div>

            <label className={styles.fieldLabel}>
              Biografía artística
              <textarea
                value={profile.bio}
                maxLength={2000}
                placeholder="Comparte tu recorrido, repertorio e intereses musicales..."
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                className={styles.textarea}
              />
            </label>

            <label className={styles.fieldLabel}>
              Sitio web o portafolio
              <input
                value={profile.websiteUrl}
                maxLength={240}
                placeholder="https://..."
                onChange={(e) => setProfile({ ...profile, websiteUrl: e.target.value })}
                className={styles.input}
              />
            </label>

            <div className={styles.formGrid3}>
              <label className={styles.fieldLabel}>
                YouTube
                <input
                  value={profile.youtube}
                  maxLength={240}
                  placeholder="URL canal"
                  onChange={(e) => setProfile({ ...profile, youtube: e.target.value })}
                  className={styles.input}
                />
              </label>
              <label className={styles.fieldLabel}>
                Instagram
                <input
                  value={profile.instagram}
                  maxLength={240}
                  placeholder="@usuario o URL"
                  onChange={(e) => setProfile({ ...profile, instagram: e.target.value })}
                  className={styles.input}
                />
              </label>
              <label className={styles.fieldLabel}>
                Spotify
                <input
                  value={profile.spotify}
                  maxLength={240}
                  placeholder="URL artista"
                  onChange={(e) => setProfile({ ...profile, spotify: e.target.value })}
                  className={styles.input}
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button disabled={saving} className={styles.primaryBtn}>
                {saving ? "Guardando..." : "Guardar perfil público"}
              </button>
              {message ? (
                <p role="status" className={styles.statusSuccess}>
                  {message}
                </p>
              ) : null}
            </div>
          </form>
        </section>
      ) : null}

      {activeTab === "favorites" ? (
        <section id="favoritos" className={styles.panel} role="tabpanel">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className={styles.eyebrow}>
                <BookmarkBorderRoundedIcon sx={{ fontSize: 13, verticalAlign: "-2px", marginRight: "4px" }} />
                Tu selección personal
              </p>
              <h2 className={styles.panelHeading}>Atril de favoritos</h2>
              <p className={styles.panelSub}>Acceso rápido a las obras que estás estudiando.</p>
            </div>
            <Link href="/biblioteca" className={styles.inlineAction}>
              Explorar más obras →
            </Link>
          </div>

          {favoritesError ? (
            <p role="alert" className={`${styles.statusError} mt-4`}>
              {favoritesError}
            </p>
          ) : null}

          {!favorites.length && !favoritesError ? (
            <div className={styles.emptyState}>
              <p>
                Aún no has guardado obras en tu atril. Marca cualquier partitura desde la biblioteca
                para retomarla aquí.
              </p>
              <div className="mt-4 flex justify-center">
                <Link href="/biblioteca" className={styles.primaryBtn}>
                  Ir a la biblioteca
                </Link>
              </div>
            </div>
          ) : null}

          {favorites.length ? (
            <div className={styles.favoritesGrid}>
              {favorites.map((work) => (
                <article key={work.id} className={styles.favCard}>
                  <div>
                    <h3 className={styles.favTitle}>{work.title}</h3>
                    <p className={styles.favComposer}>{work.composer}</p>
                  </div>
                  <div className={styles.favFooter}>
                    <Link href={`/workspace/${work.slug}`} className={styles.inlineAction}>
                      Abrir estudio →
                    </Link>
                    <Link href={`/obra/${work.slug}`} className={styles.outlineBtn}>
                      Ficha
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "creator" ? (
        <section id="creadores" className={styles.panel} role="tabpanel">
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#faf1ea] text-[#933a20]">
              {isCreator ? (
                <VerifiedOutlinedIcon fontSize="small" />
              ) : (
                <LibraryMusicOutlinedIcon fontSize="small" />
              )}
            </span>
            <div className="min-w-0">
              <p className={styles.eyebrow}>Publicación editorial</p>
              <h2 className={styles.panelHeading}>Programa Editorial de Creadores</h2>
              <p className={styles.panelSub}>
                El eje de producción es independiente de tu membresía de escucha. Como creador
                puedes publicar ediciones MusicXML verificadas y compartir tus arreglos con la
                comunidad.
              </p>
            </div>
          </div>

          <div className={styles.creatorLayout}>
            <div className={styles.creatorActions}>
              {isCreator ? (
                <Link href="/studio" className={styles.primaryBtn}>
                  Abrir Creator Studio
                  <LaunchRoundedIcon sx={{ fontSize: 15 }} />
                </Link>
              ) : isPendingCreator ? (
                <span className={styles.pendingPill}>
                  Solicitud de creador en revisión editorial
                </span>
              ) : (
                <button
                  type="button"
                  disabled={applyingCreator}
                  onClick={() => void applyForCreator()}
                  className={styles.primaryBtn}
                >
                  {applyingCreator ? "Enviando solicitud..." : "Solicitar acceso a Creator Studio"}
                </button>
              )}

              <Link href="/laboratorio-partituras" className={styles.outlineBtn}>
                Laboratorio MusicXML
              </Link>
              <Link href="/pricing" className={styles.inlineAction}>
                Consultar planes de membresía →
              </Link>
            </div>

            {creatorMessage ? (
              <p role="status" className={styles.statusSuccess}>
                {creatorMessage}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {activeTab === "security" ? (
        <div id="acceso" role="tabpanel">
          <AccessSettings />
        </div>
      ) : null}
    </div>
  );
}
