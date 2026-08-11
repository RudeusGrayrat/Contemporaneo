"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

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

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Sesion invalida.");
        setUser(data.user);
      })
      .catch((caughtError) => setError(caughtError.message));
  }, []);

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
        <h2 className="font-serif text-2xl font-bold">Proximos modulos</h2>
        <ul className="mt-5 space-y-3 text-[#5f514c]">
          <li>Favoritos y guardados</li>
          <li>Compras y descargas</li>
          <li>Instrumentos y redes sociales</li>
          <li>Comentarios recientes</li>
        </ul>
      </section>
    </div>
  );
}
