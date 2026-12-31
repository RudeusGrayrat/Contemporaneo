"use client";
import AccessSettings from "./AccessSettings";

import BookmarkBorderRoundedIcon from "@mui/icons-material/BookmarkBorderRounded";
import LaunchRoundedIcon from "@mui/icons-material/LaunchRounded";
import LibraryMusicOutlinedIcon from "@mui/icons-material/LibraryMusicOutlined";
import PublicRoundedIcon from "@mui/icons-material/PublicRounded";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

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

const inputClass =
  "mt-1.5 block w-full rounded-xl border border-[#d8c8bc] bg-white px-3.5 py-2.5 text-sm text-[#201816] outline-none transition focus:border-[#8d3f21] focus:ring-2 focus:ring-[#8d3f21]/10";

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

export default function AccountPanel() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");
  const [preferredMode,setPreferredMode]=useState("easy");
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
  const [favorites, setFavorites] = useState<Array<{ id: string; slug: string; title: string; composer: string }>>([]);
  const [favoritesError, setFavoritesError] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Sesión inválida.");
        setUser(data.user);
        setPreferredMode(document.cookie.match(/(?:^|;\s*)contemporaneo_player_mode=(easy|pro)/)?.[1] || (data.user?.experienceLevel==="professional"?"pro":"easy"));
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
        setProfile(current=>({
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
      if (!response.ok) throw new Error(payload.message || payload.error || "No se pudo enviar la solicitud.");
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
    return <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p>;
  }

  if (!user) {
    return <p className="text-[#5f514c]">Cargando tu espacio personal...</p>;
  }

  const isCreator = user.roles.includes("creator") || user.roles.includes("admin");
  const isPendingCreator = user.creatorStatus === "pending";

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="rounded-3xl border border-[#ead8ca] bg-white/90 p-8 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8d3f21]">Mi cuenta</p>
              <h1 className="mt-2 font-serif text-4xl font-bold text-[#201816] sm:text-5xl">{user.displayName}</h1>
              <p className="mt-2 text-sm text-[#5f514c]">@{user.username} · {user.email}</p>
            </div>
            <Link
              href={`/perfil/${user.username}`}
              className="inline-flex items-center gap-2 rounded-xl border border-[#dfc9b9] bg-[#fff9f4] px-4 py-2.5 text-xs font-bold text-[#8d3f21] transition hover:border-[#8d3f21] hover:bg-[#f7ece4]"
            >
              <PublicRoundedIcon sx={{ fontSize: 16 }} />
              Ver perfil público
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {user.roles.map((role) => (
              <span key={role} className="rounded-full bg-[#f7ece4] px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#8d3f21]">
                {roleLabels[role] ?? role}
              </span>
            ))}
            <span className="rounded-full border border-[#ead8ca] bg-[#fffdfb] px-3.5 py-1.5 text-xs font-semibold text-[#5f514c]">
              Plan: {planLabels[user.subscriptionTier || "free"] ?? (user.subscriptionTier || "Gratis")}
            </span>
          </div>

          <AccessSettings />
          <div id="creadores" className="mt-7 scroll-mt-24 rounded-2xl border border-[#ead8ca] bg-[#fff9f4] p-5">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f3e3d7] text-[#8d3f21]">
                {isCreator ? <VerifiedOutlinedIcon fontSize="small" /> : <LibraryMusicOutlinedIcon fontSize="small" />}
              </span>
              <div className="min-w-0 flex-1">
                <strong className="block font-serif text-lg text-[#201816]">Programa Editorial de Creadores</strong>
                <p className="mt-1 text-xs leading-5 text-[#5f514c]">
                  El eje de producción es independiente de tu membresía de escucha. Como creador puedes publicar ediciones MusicXML verificadas.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Link href="/laboratorio-partituras" className="rounded-xl border border-[#d8c8bc] bg-white px-4 py-2.5 text-xs font-bold text-[#6d4f40] transition hover:border-[#8d3f21] hover:text-[#8d3f21]">
                    Laboratorio MusicXML
                  </Link>
                  {isCreator ? (
                    <Link
                      href="/studio"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#201816] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#382b27]"
                    >
                      Abrir Creator Studio <LaunchRoundedIcon sx={{ fontSize: 14 }} />
                    </Link>
                  ) : isPendingCreator ? (
                    <span className="rounded-lg border border-[#d7aa69] bg-[#fff5df] px-3 py-2 text-xs font-bold text-[#815b1d]">
                      Solicitud de creador en revisión editorial
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={applyingCreator}
                      onClick={() => void applyForCreator()}
                      className="rounded-xl bg-[#8d3f21] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#733217] disabled:opacity-50"
                    >
                      {applyingCreator ? "Enviando solicitud..." : "Solicitar acceso a Creator Studio"}
                    </button>
                  )}
                  <Link href="/pricing" className="text-xs font-bold text-[#8d3f21] hover:underline">
                    Consultar planes de membresía →
                  </Link>
                </div>
                {creatorMessage ? <p className="mt-3 text-xs font-semibold text-[#6e5143]">{creatorMessage}</p> : null}
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#efe2d8] pt-5">
            <span className="text-xs text-[#7a6860]">
              Miembro desde {new Date(user.createdAt).toLocaleDateString("es-ES", { year: "numeric", month: "long" })}
            </span>
            <button
              className="rounded-xl border border-[#ead8ca] px-4 py-2.5 text-sm font-bold text-[#8d3f21] transition hover:bg-[#fff4ec]"
              onClick={logout}
            >
              Cerrar sesión
            </button>
          </div>
        </section>

        <section id="configuracion" className="rounded-3xl border border-[#ead8ca] bg-white/85 p-8 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8d3f21]">Identidad pública</p>
          <h2 className="mt-2 font-serif text-3xl font-bold text-[#201816]">Tu perfil musical</h2>
          <form onSubmit={saveProfile} className="mt-5 space-y-4">
            <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#5e4b43]">
              Vista inicial en este dispositivo
              <select value={preferredMode} onChange={e=>setPreferredMode(e.target.value)} className={inputClass}>
               <option value="easy">Instrumentos</option>
               <option value="pro">Partitura</option>
              </select>
            </label>
            <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#5e4b43]">
              Perfil musical
              <select
                value={profile.experienceLevel}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    experienceLevel: e.target.value as "beginner" | "student" | "professional",
                  })
                }
                className={inputClass}
              >
                <option value="beginner">Aficionado</option>
                <option value="student">Estudiante</option>
                <option value="professional">Intérprete o docente</option>
              </select>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#5e4b43]">
                Especialidad / titular
                <input
                  value={profile.headline}
                  maxLength={100}
                  placeholder="Ej. Violonchelista · Música de cámara"
                  onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#5e4b43]">
                Ciudad / país
                <input
                  value={profile.location}
                  maxLength={100}
                  placeholder="Ej. Madrid / Buenos Aires"
                  onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                  className={inputClass}
                />
              </label>
            </div>

            <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#5e4b43]">
              Biografía artística
              <textarea
                value={profile.bio}
                maxLength={2000}
                placeholder="Comparte tu recorrido, repertorio e intereses musicales..."
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                className={inputClass + " min-h-28"}
              />
            </label>

            <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#5e4b43]">
              Sitio web o portafolio
              <input
                value={profile.websiteUrl}
                maxLength={240}
                placeholder="https://..."
                onChange={(e) => setProfile({ ...profile, websiteUrl: e.target.value })}
                className={inputClass}
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#5e4b43]">
                YouTube
                <input
                  value={profile.youtube}
                  maxLength={240}
                  placeholder="URL canal"
                  onChange={(e) => setProfile({ ...profile, youtube: e.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#5e4b43]">
                Instagram
                <input
                  value={profile.instagram}
                  maxLength={240}
                  placeholder="@usuario o URL"
                  onChange={(e) => setProfile({ ...profile, instagram: e.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#5e4b43]">
                Spotify
                <input
                  value={profile.spotify}
                  maxLength={240}
                  placeholder="URL artista"
                  onChange={(e) => setProfile({ ...profile, spotify: e.target.value })}
                  className={inputClass}
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                disabled={saving}
                className="rounded-xl bg-[#8d3f21] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#733217] disabled:opacity-50"
              >
                {saving ? "Guardando..." : "Guardar perfil público"}
              </button>
              {message ? <p role="status" className="text-xs font-semibold text-[#2f6a3a]">{message}</p> : null}
            </div>
          </form>
        </section>
      </div>

      <section className="rounded-3xl border border-[#ead8ca] bg-white/85 p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f7ece4] text-[#8d3f21]">
              <BookmarkBorderRoundedIcon fontSize="small" />
            </span>
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#201816]">Atril de favoritos</h2>
              <p className="text-xs text-[#68574f]">Acceso rápido a las obras que estás estudiando.</p>
            </div>
          </div>
          <Link href="/biblioteca" className="text-xs font-bold text-[#8d3f21] hover:underline">
            Explorar más obras →
          </Link>
        </div>

        {favoritesError ? <p role="alert" className="mt-4 text-sm text-red-700">{favoritesError}</p> : null}
        {!favorites.length && !favoritesError ? (
          <p className="mt-5 rounded-2xl border border-dashed border-[#dfcabb] bg-[#fffaf6] p-6 text-sm text-[#5f514c]">
            Aún no has guardado obras en tu atril. Marca cualquier partitura desde la biblioteca para retomarla aquí.
          </p>
        ) : null}

        {favorites.length ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.map((work) => (
              <article key={work.id} className="flex flex-col justify-between rounded-2xl border border-[#ead8ca] bg-[#fffdfb] p-5 transition hover:border-[#c89278]">
                <div>
                  <h3 className="font-serif text-xl font-bold text-[#201816]">{work.title}</h3>
                  <p className="mt-1 text-xs font-semibold text-[#8d3f21]">{work.composer}</p>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#f0e4db] pt-3">
                  <Link
                    href={`/workspace/${work.slug}`}
                    className="text-xs font-bold text-[#8d3f21] transition hover:underline"
                  >
                    Abrir estudio →
                  </Link>
                  <Link
                    href={`/obra/${work.slug}`}
                    className="rounded-lg border border-[#d8c8bc] px-3 py-1.5 text-xs font-bold text-[#68574f] transition hover:border-[#8d3f21] hover:text-[#8d3f21]"
                  >
                    Ficha
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
