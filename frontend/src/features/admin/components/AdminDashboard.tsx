"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type AdminSummary = {
  metrics: { users: number; admins: number; members: number; creators: number };
  recentUsers: Array<{ id: string; displayName: string; email: string; roles: string[] }>;
};

type ReviewWork = { id: string; title: string; composer: string; slug: string };
type AdminUser = {
  id: string;
  username?: string;
  displayName: string;
  email: string;
  roles: string[];
  subscriptionTier?: string;
  creatorStatus?: string;
};

export default function AdminDashboard() {
  const router = useRouter();
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [error, setError] = useState("");
  const [works, setWorks] = useState<ReviewWork[]>([]);
  const [reason, setReason] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [users, setUsers] = useState<AdminUser[]>([]);

  async function loadReview() {
    const response = await fetch("/api/admin/review", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || data.error || "No se pudo cargar la revision.");
    setWorks(data.works);
  }

  useEffect(() => {
    fetch("/api/admin/summary")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "No tienes permisos de admin.");
        setSummary(data);
      })
      .catch((caughtError) => setError(caughtError.message));
    fetch("/api/admin/review", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || data.error || "No se pudo cargar la revision.");
        setWorks(data.works);
      })
      .catch((caughtError) => setError(caughtError.message));
    fetch("/api/admin/users", { cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error("No se pudieron cargar los usuarios.");
      return response.json();
    }).then((data) => setUsers(data.users)).catch((caughtError) => setError(caughtError.message));
  }, []);

  async function grant(user: AdminUser, action: "creator") {
    setBusy(user.id);
    setError("");
    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}/${action}`, { method: "PATCH" });
      const data = await response.json();
      if (!response.ok || !data.user) throw new Error(data.message || "No se pudo actualizar el usuario.");
      setUsers((current) => current.map((item) => item.id === user.id ? data.user : item));
      const summaryResponse = await fetch("/api/admin/summary");
      if (summaryResponse.ok) setSummary(await summaryResponse.json());
    } catch (caught) { setError(caught instanceof Error ? caught.message : "No se pudo actualizar el usuario."); }
    finally { setBusy(""); }
  }

  async function review(work: ReviewWork, action: "publish" | "block") {
    setBusy(work.id);
    setError("");
    try {
      const url = action === "publish" ? `/api/studio/works/${encodeURIComponent(work.id)}/publish` : `/api/admin/review/${encodeURIComponent(work.id)}/block`;
      const response = await fetch(url, { method: "PATCH", ...(action === "block" ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason: reason[work.id] || "" }) } : {}) });
      const data = await response.json();
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(" ") : data.message || data.error || "No se pudo completar la revision.");
      await loadReview();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "No se pudo completar la revision."); }
    finally { setBusy(""); }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  if (error && !summary) {
    return <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-100">{error}</p>;
  }

  return (
    <section className="mx-auto max-w-7xl">
      <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#e6b99f]">Admin</p>
          <h1 className="mt-3 font-serif text-5xl font-bold">Panel del creador</h1>
          <p className="mt-4 max-w-2xl text-[#ead8ca]">
            Gestiona obras, usuarios, ventas, pedidos personalizados y moderacion desde una zona privada.
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/studio" className="rounded-lg bg-[#e6b99f] px-5 py-3 font-bold text-[#201816]">
            Gestionar contenido
          </Link>
          <button className="rounded-lg border border-white/15 px-5 py-3 font-bold text-[#ead8ca]" onClick={logout}>
            Cerrar sesion
          </button>
        </div>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-4">
        <article className="rounded-2xl border border-white/10 bg-white/10 p-6">
          <p className="text-sm text-[#ead8ca]">Usuarios</p>
          <strong className="mt-2 block text-4xl">{summary?.metrics.users ?? "..."}</strong>
        </article>
        <article className="rounded-2xl border border-white/10 bg-white/10 p-6">
          <p className="text-sm text-[#ead8ca]">Admins</p>
          <strong className="mt-2 block text-4xl">{summary?.metrics.admins ?? "..."}</strong>
        </article>
        <article className="rounded-2xl border border-white/10 bg-white/10 p-6">
          <p className="text-sm text-[#ead8ca]">Miembros</p>
          <strong className="mt-2 block text-4xl">{summary?.metrics.members ?? "..."}</strong>
        </article>
        <article className="rounded-2xl border border-white/10 bg-white/10 p-6">
          <p className="text-sm text-[#ead8ca]">Creadores</p>
          <strong className="mt-2 block text-4xl">{summary?.metrics.creators ?? "..."}</strong>
        </article>
      </div>

      <section className="mt-10 rounded-2xl border border-white/10 bg-white/10 p-6">
        <h2 className="font-serif text-2xl font-bold">Obras pendientes de revision</h2>
        {error ? <p role="alert" className="mt-4 text-red-200">{error}</p> : null}
        {!works.length ? <p className="mt-4 text-[#ead8ca]">No hay obras pendientes.</p> : null}
        {works.map((work) => <article key={work.id} className="mt-5 border-t border-white/15 pt-5">
          <h3 className="font-bold">{work.title} · {work.composer}</h3>
          <Link className="mt-2 inline-block underline" href={`/workspace/${work.slug}`}>Revisar partitura</Link>
          <div className="mt-3 flex flex-wrap gap-2">
            <button disabled={!!busy} onClick={() => void review(work, "publish")} className="rounded bg-[#e6b99f] px-4 py-2 font-bold text-[#201816] disabled:opacity-50">Publicar</button>
            <input value={reason[work.id] || ""} onChange={(event) => setReason({ ...reason, [work.id]: event.target.value })} placeholder="Motivo del bloqueo (minimo 5 caracteres)" maxLength={500} className="min-w-72 flex-1 rounded px-3 py-2 text-[#201816]" />
            <button disabled={!!busy || (reason[work.id]?.trim().length || 0) < 5} onClick={() => void review(work, "block")} className="rounded border border-red-200 px-4 py-2 disabled:opacity-50">Bloquear</button>
          </div>
        </article>)}
      </section>
      <section className="mt-6 rounded-2xl border border-white/10 bg-white/10 p-6">
        <h2 className="font-serif text-2xl font-bold">Usuarios</h2>
        <p className="mt-2 text-sm text-[#ead8ca]">Las activaciones son manuales y no representan un pago.</p>
        {users.map((user) => <article key={user.id} className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/15 pt-4">
          <div className="min-w-56 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <strong>{user.displayName}</strong>
              {user.creatorStatus === "pending" ? (
                <span className="rounded-full bg-[#e6b99f] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#201816]">
                  Solicita Creator Studio
                </span>
              ) : null}
              {user.username ? (
                <Link href={`/perfil/${user.username}`} className="text-xs text-[#e6b99f] underline">
                  @{user.username}
                </Link>
              ) : null}
            </div>
            <p className="text-sm text-[#ead8ca]">{user.email} · {user.roles.join(", ")} · Plan {(user.subscriptionTier || "free").toUpperCase()}</p>
          </div>
          <button disabled={!!busy || user.roles.includes("creator")} onClick={() => void grant(user, "creator")} className="rounded border px-3 py-2 text-sm disabled:opacity-40">{user.creatorStatus === "pending" ? "Aprobar creador" : "Activar creador"}</button>
        </article>)}
      </section>
    </section>
  );
}
