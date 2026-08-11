"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Viewer = {
  status: "guest" | "authenticated";
  displayName: string;
  roles: string[];
  subscriptionTier: string;
  creatorStatus: string;
  permissions: string[];
};

type Work = {
  id: string;
  slug: string;
  title: string;
  composer: string;
  arranger: string;
  instrument: string;
  level: string;
  tempo: number;
  key: string;
  timeSignature: string;
  summary: string;
  tablatureLines: string[];
};

type Resource = {
  id: string;
  title: string;
  kind: "preview" | "playback" | "download" | "workspace";
  access: "free" | "registered" | "premium" | "creator" | "admin";
  description: string;
  allowed: boolean;
  actionLabel: string;
  lockedReason: string | null;
  mockUrl: string | null;
};

type WorkResponse = {
  work: Work | null;
  viewer: Viewer;
  resources: Resource[];
  simulatedActions: Record<string, string>;
};

const accessLabels: Record<Resource["access"], string> = {
  free: "Gratis",
  registered: "Registrado",
  premium: "Miembro",
  creator: "Creador",
  admin: "Admin",
};

export default function TablatureViewer({ slug }: { slug: string }) {
  const [data, setData] = useState<WorkResponse | null>(null);
  const [error, setError] = useState("");
  const [activeResource, setActiveResource] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/content/works/${slug}`)
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "No se pudo cargar la obra.");
        setData(payload);
      })
      .catch((caughtError) => setError(caughtError.message));
  }, [slug]);

  const allowedCount = useMemo(() => data?.resources.filter((resource) => resource.allowed).length ?? 0, [data]);

  if (error) {
    return <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">{error}</div>;
  }

  if (!data) {
    return <div className="rounded-2xl border border-[#ead8ca] bg-white/80 p-6 text-[#5f514c]">Cargando visor...</div>;
  }

  if (!data.work) {
    return <div className="rounded-2xl border border-[#ead8ca] bg-white/80 p-6">Obra no encontrada.</div>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className="rounded-2xl border border-[#ead8ca] bg-white/90 p-6 shadow-sm">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#8d3f21]">Visor demo de tablatura</p>
            <h1 className="mt-3 font-serif text-5xl font-bold text-[#201816]">{data.work.title}</h1>
            <p className="mt-3 max-w-2xl leading-7 text-[#5f514c]">{data.work.summary}</p>
          </div>
          <div className="rounded-2xl bg-[#f7ece4] p-4 text-sm text-[#5f514c]">
            <strong className="block text-[#201816]">{data.viewer.displayName}</strong>
            <span>{data.viewer.status === "guest" ? "Modo invitado" : `Roles: ${data.viewer.roles.join(", ")}`}</span>
          </div>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-4">
          {[
            ["Instrumento", data.work.instrument],
            ["Nivel", data.work.level],
            ["Tempo", `${data.work.tempo} BPM`],
            ["Tonalidad", `${data.work.key} · ${data.work.timeSignature}`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-[#ead8ca] bg-[#fff9f4] p-4">
              <span className="text-xs uppercase tracking-[0.16em] text-[#8d3f21]">{label}</span>
              <strong className="mt-1 block text-[#201816]">{value}</strong>
            </div>
          ))}
        </div>

        <div className="mt-8 overflow-hidden rounded-2xl border border-[#ead8ca] bg-[#201816] text-[#fff9f4] shadow-inner">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <span className="font-bold">Tablatura simulada</span>
            <span className="text-sm text-[#ead8ca]">Preview funcional</span>
          </div>
          <pre className="overflow-x-auto p-5 font-mono text-sm leading-8">
            {data.work.tablatureLines.join("\n")}
          </pre>
        </div>

        {activeResource ? (
          <div className="mt-6 rounded-2xl border border-[#c89278] bg-[#fff4ec] p-5 text-[#5f514c]">
            <strong className="block text-[#201816]">Accion simulada</strong>
            <p className="mt-2">Se ejecuto: {activeResource}. Luego aqui conectaremos audio, archivos reales o workspace musical.</p>
          </div>
        ) : null}
      </section>

      <aside className="space-y-5">
        <section className="rounded-2xl border border-[#ead8ca] bg-white/90 p-5 shadow-sm">
          <h2 className="font-serif text-2xl font-bold text-[#201816]">Permisos actuales</h2>
          <p className="mt-2 text-sm leading-6 text-[#5f514c]">
            Tienes {allowedCount} de {data.resources.length} recursos disponibles.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {data.viewer.permissions.slice(0, 8).map((permission) => (
              <span key={permission} className="rounded-full bg-[#f7ece4] px-3 py-1 text-xs font-bold text-[#8d3f21]">
                {permission}
              </span>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-[#ead8ca] bg-white/90 p-5 shadow-sm">
          <h2 className="font-serif text-2xl font-bold text-[#201816]">Recursos</h2>
          <div className="mt-5 space-y-3">
            {data.resources.map((resource) => (
              <article key={resource.id} className={`rounded-xl border p-4 ${resource.allowed ? "border-[#c89278] bg-[#fff9f4]" : "border-[#ead8ca] bg-white opacity-75"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="rounded-full bg-[#f7ece4] px-2 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8d3f21]">
                      {accessLabels[resource.access]}
                    </span>
                    <h3 className="mt-3 font-bold text-[#201816]">{resource.title}</h3>
                  </div>
                  <span className={resource.allowed ? "text-[#2f7d32]" : "text-[#9b2f20]"}>{resource.allowed ? "OK" : "Bloq."}</span>
                </div>
                <p className="mt-2 text-sm leading-6 text-[#5f514c]">{resource.description}</p>
                {resource.lockedReason ? <p className="mt-2 text-xs font-bold text-[#9b2f20]">{resource.lockedReason}</p> : null}
                <button
                  className="mt-4 w-full rounded-xl px-4 py-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:bg-[#ead8ca] disabled:text-[#8f817a] enabled:bg-[#8d3f21] enabled:text-white enabled:hover:bg-[#733217]"
                  disabled={!resource.allowed}
                  onClick={() => setActiveResource(`${resource.actionLabel} · ${resource.title}`)}
                >
                  {resource.actionLabel}
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-[#ead8ca] bg-[#fffaf6] p-5 text-sm leading-6 text-[#5f514c]">
          <strong className="block text-[#201816]">Pruebas sugeridas</strong>
          <p className="mt-2">1. Entra sin login: solo gratis.</p>
          <p>2. Registrate: usuario comun, sin premium.</p>
          <p>3. Entra como admin: todo desbloqueado.</p>
          <Link className="mt-4 inline-flex font-bold text-[#8d3f21]" href="/login">Cambiar usuario</Link>
        </section>
      </aside>
    </div>
  );
}