"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type User = {
  displayName: string;
  email: string;
  username: string;
  roles: string[];
  createdAt: string;
};

export default function AccountPanel() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState({ headline: "", bio: "", location: "" });
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [favorites, setFavorites] = useState<Array<{ id: string; slug: string; title: string; composer: string }>>([]);
  const [favoritesError, setFavoritesError] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Sesion invalida.");
        setUser(data.user);
      })
      .catch((caughtError) => setError(caughtError.message));
    fetch("/api/profile")
      .then(async (response) => {
        if (!response.ok) throw new Error("No se pudo cargar el perfil.");
        const data = await response.json();
        setProfile({ headline: data.profile?.headline || "", bio: data.profile?.bio || "", location: data.profile?.location || "" });
      })
      .catch((caughtError) => setError(caughtError.message));
    fetch("/api/favorites").then(async (response) => {
      if (!response.ok) throw new Error("No se pudieron cargar tus favoritos.");
      const data = await response.json();
      setFavorites(data.works);
    }).catch((caughtError) => setFavoritesError(caughtError.message));
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile) });
      if (!response.ok) throw new Error("No se pudo guardar el perfil.");
      setMessage("Perfil guardado.");
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "No se pudo guardar el perfil.");
    } finally { setSaving(false); }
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
    return <p className="text-[#5f514c]">Cargando tu perfil...</p>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
      <section className="rounded-2xl border border-[#ead8ca] bg-white/85 p-8 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#8d3f21]">Mi cuenta</p>
        <h1 className="mt-3 font-serif text-5xl font-bold">{user.displayName}</h1>
        <p className="mt-3 text-[#5f514c]">@{user.username} · {user.email}</p>
        <div className="mt-6 inline-flex rounded-full bg-[#f7ece4] px-4 py-2 text-sm font-bold text-[#8d3f21]">
          Roles: {user.roles.join(", ")}
        </div>
        <button className="mt-8 block rounded-xl border border-[#ead8ca] px-5 py-3 font-bold text-[#8d3f21]" onClick={logout}>
          Cerrar sesion
        </button>
      </section>

      <section className="rounded-2xl border border-[#ead8ca] bg-white/70 p-8 shadow-sm">
        <h2 className="font-serif text-2xl font-bold">Tu perfil musical</h2>
        <form onSubmit={saveProfile} className="mt-5 space-y-4">
          <label className="block text-sm font-semibold">Presentacion<input value={profile.headline} maxLength={100} onChange={(e) => setProfile({ ...profile, headline: e.target.value })} className="mt-1 block w-full rounded border border-[#d8c8bc] p-2" /></label>
          <label className="block text-sm font-semibold">Ubicacion<input value={profile.location} maxLength={100} onChange={(e) => setProfile({ ...profile, location: e.target.value })} className="mt-1 block w-full rounded border border-[#d8c8bc] p-2" /></label>
          <label className="block text-sm font-semibold">Biografia<textarea value={profile.bio} maxLength={2000} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} className="mt-1 block min-h-28 w-full rounded border border-[#d8c8bc] p-2" /></label>
          <button disabled={saving} className="rounded bg-[#8d3f21] px-4 py-2 font-bold text-white disabled:opacity-50">{saving ? "Guardando..." : "Guardar perfil"}</button>
          {message ? <p role="status" className="text-sm">{message}</p> : null}
        </form>
      </section>
      <section className="rounded-2xl border border-[#ead8ca] bg-white/70 p-8 shadow-sm lg:col-span-2">
        <h2 className="font-serif text-2xl font-bold">Mis favoritos</h2>
        {favoritesError ? <p role="alert" className="mt-4 text-red-700">{favoritesError}</p> : null}
        {!favorites.length && !favoritesError ? <p className="mt-4 text-[#5f514c]">Guarda obras desde la biblioteca para encontrarlas aqui.</p> : null}
        <ul className="mt-4 space-y-3">{favorites.map((work) => <li key={work.id}><Link className="font-bold text-[#8d3f21] underline" href={"/workspace/" + work.slug}>{work.title}</Link> <span className="text-[#5f514c]">· {work.composer}</span></li>)}</ul>
      </section>
    </div>
  );
}
