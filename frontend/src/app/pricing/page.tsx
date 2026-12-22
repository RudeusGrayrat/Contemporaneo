"use client";

import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import LibraryMusicOutlinedIcon from "@mui/icons-material/LibraryMusicOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import Link from "next/link";
import { useEffect, useState } from "react";

type Plan = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  currency: string;
  billingInterval: string;
  tier: string;
  features: string[];
};

type SessionUser = {
  displayName: string;
  roles: string[];
  subscriptionTier?: string;
  creatorStatus?: string;
};

function formatPrice(cents: number, currency: string) {
  if (cents === 0) return "Gratis";
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: currency || "USD",
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export default function PricingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/memberships/plans", { cache: "no-store" }),
      fetch("/api/auth/me", { cache: "no-store" }),
    ])
      .then(async ([plansRes, authRes]) => {
        if (plansRes.ok) {
          const pData = await plansRes.json();
          if (active) setPlans(pData.plans ?? []);
        }
        if (authRes.ok) {
          const aData = await authRes.json();
          if (active) setUser(aData.user ?? null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentTier = user?.subscriptionTier ?? (user ? "free" : "");

  return (
    <main className="min-h-svh overflow-x-clip bg-[#fff9f4] px-4 pb-24 pt-20 text-[#201816] sm:px-6 sm:pt-24 lg:px-10">
      <section className="mx-auto max-w-[1280px]">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#f3e3d7] px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#8d3f21]">
            <AutoAwesomeOutlinedIcon sx={{ fontSize: 15 }} />
            Membresías Contemporáneo
          </span>
          <h1 className="mt-4 font-serif text-[clamp(2.25rem,4.2vw,4.25rem)] font-bold leading-tight">
            Estudia cada obra con la profundidad que merece
          </h1>
          <p className="mx-auto mt-3 max-w-3xl text-base leading-7 text-[#5f514c]">
            Explora las obras gratuitas y compara las opciones para tu estudio. Los pagos están en prueba y no generan cargos ni activan membresías.
          </p>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 animate-pulse rounded-3xl border border-[#ead8ca] bg-white/75" />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:items-stretch lg:gap-6">
            {plans.map((plan) => {
              const isHighlighted = plan.tier === "plus";
              const isCurrent = Boolean(user) && currentTier === plan.tier;

              return (
                <article
                  key={plan.id}
                  className={
                    "relative flex min-w-0 flex-col rounded-3xl border p-5 sm:p-7 lg:p-8 transition " +
                    (isHighlighted ? "order-first sm:col-span-2 lg:order-none lg:col-span-1 lg:-translate-y-2 " : "") +
                    (isHighlighted
                      ? "border-[#8d3f21] bg-[#221714] text-[#fff9f4] shadow-2xl shadow-[#8d3f21]/20"
                      : "border-[#e7d6c9] bg-white text-[#201816] shadow-sm")
                  }
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={
                          "rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] " +
                          (isHighlighted ? "bg-[#8d3f21] text-white" : "bg-[#f7ece4] text-[#8d3f21]")
                        }
                      >
                        {isHighlighted ? "Recomendado" : `Plan ${plan.name}`}
                      </span>
                      {isCurrent ? (
                        <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-200">
                          Tu plan actual
                        </span>
                      ) : null}
                    </div>

                    <h2 className="mt-5 font-serif text-3xl font-bold">{plan.name}</h2>
                    <div className="mt-3 flex flex-wrap items-baseline gap-1.5">
                      <strong className="font-serif text-[clamp(1.7rem,8vw,2.35rem)] font-bold tabular-nums [overflow-wrap:anywhere]">
                        {formatPrice(plan.priceCents, plan.currency)}
                      </strong>
                      {plan.priceCents > 0 ? (
                        <span className={"text-sm " + (isHighlighted ? "text-[#dec6b8]" : "text-[#6f5d54]")}>
                          / {plan.billingInterval === "month" ? "mes" : plan.billingInterval}
                        </span>
                      ) : null}
                    </div>

                    <p className={"mt-4 text-sm leading-6 " + (isHighlighted ? "text-[#e5d2c6]" : "text-[#5f514c]")}>
                      {plan.description}
                    </p>

                    <ul className="mt-6 space-y-3 border-t border-current/10 pt-6 text-sm">
                      {plan.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2.5">
                          <CheckCircleOutlineRoundedIcon
                            fontSize="small"
                            className={isHighlighted ? "mt-0.5 text-[#f0b99b]" : "mt-0.5 text-[#8d3f21]"}
                          />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-auto pt-8">
                    {plan.priceCents === 0 ? (
                      <Link
                        href={user ? "/biblioteca" : "/registro"}
                        className={
                          "inline-flex w-full items-center justify-center rounded-xl px-5 py-3.5 text-sm font-bold transition " +
                          (isHighlighted
                            ? "bg-[#e6b99f] text-[#201816] hover:bg-[#f2ceb8]"
                            : "border border-[#d8c8bc] bg-[#fffaf6] text-[#201816] hover:border-[#8d3f21] hover:text-[#8d3f21]")
                        }
                      >
                        {user ? "Explorar catálogo gratuito" : "Crear cuenta gratuita"}
                      </Link>
                    ) : isCurrent ? (
                      <Link
                        href="/biblioteca"
                        className="inline-flex w-full items-center justify-center rounded-xl bg-[#e6b99f] px-5 py-3.5 text-sm font-bold text-[#201816]"
                      >
                        Ir a tu biblioteca completa
                      </Link>
                    ) : (
                      <Link href={"/pago?tipo=plan&item="+encodeURIComponent(plan.id)}
                        className={
                          "inline-flex w-full items-center justify-center rounded-xl px-5 py-3.5 text-sm font-bold transition " +
                          (isHighlighted
                            ? "bg-[#e6b99f] text-[#201816] hover:bg-[#f2ceb8]"
                            : "bg-[#201816] text-white hover:bg-[#8d3f21]")
                        }
                      >
                        Probar pago de {plan.name}
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div id="creador" className="mt-10 grid scroll-mt-6 grid-cols-1 gap-6 rounded-3xl border border-[#ead8ca] bg-white/90 p-5 shadow-sm sm:p-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#f7ece4] text-[#8d3f21]">
              <LibraryMusicOutlinedIcon />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8d3f21]">Eje de producción independiente</p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-[#201816]">
                ¿Eres compositor, transcriptor o arreglista?
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#5f514c]">
                En Contemporáneo, publicar obras no requiere pagar una membresía. El modo Creador se aprueba por calidad editorial y te da acceso a Creator Studio con validación MusicXML automatizada.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
            <Link
              href={user?.roles?.includes("creator") || user?.roles?.includes("admin") ? "/studio" : user ? "/mi-cuenta" : "/registro"}
              className="inline-flex items-center justify-center rounded-xl bg-[#8d3f21] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#733217]"
            >
              {user?.roles?.includes("creator") || user?.roles?.includes("admin")
                ? "Ir a Creator Studio"
                : "Postularme como Creador"}
            </Link>
          </div>
        </div>

        <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-[#7c6a61]">
          <ShieldOutlinedIcon sx={{ fontSize: 16 }} />
          Precios en USD · Los pagos del simulador no requieren tarjeta.
        </p>
      </section>
    </main>
  );
}
