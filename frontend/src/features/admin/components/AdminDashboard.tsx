"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type AdminSummary = {
  metrics: { users: number; admins: number; members: number; creators: number };
  recentUsers: Array<{ id: string; displayName: string; email: string; roles: string[] }>;
};

const adminAreas = ["Contenido", "Usuarios", "Ventas", "Comentarios", "Metricas"];

export default function AdminDashboard() {
  const router = useRouter();
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/summary")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "No tienes permisos de admin.");
        setSummary(data);
      })
      .catch((caughtError) => setError(caughtError.message));
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  if (error) {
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

      <div className="mt-10 grid gap-4 md:grid-cols-5">
        {adminAreas.map((area) => (
          <article key={area} className="rounded-2xl border border-white/10 bg-white/10 p-5">
            <h2 className="font-serif text-xl font-bold">{area}</h2>
            <p className="mt-2 text-sm text-[#ead8ca]">Modulo pendiente</p>
          </article>
        ))}
      </div>
    </section>
  );
}
