"use client";

import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import LibraryMusicOutlinedIcon from "@mui/icons-material/LibraryMusicOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./pricing.module.css";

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

type BillingInterval = "month" | "year";

const planSummaries: Record<string, string> = {
  free: "Explora y escucha.",
  plus: "Más recursos para tu práctica.",
  pro: "Herramientas para estudiar y crear.",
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
  const [loadError, setLoadError] = useState(false);
  const [billingInterval, setBillingInterval] = useState<BillingInterval>("month");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadPlans() {
      setLoading(true);
      setLoadError(false);
      try {
        const plansRes = await fetch("/api/memberships/plans", { cache: "no-store" });
        if (!plansRes.ok) throw new Error("No se pudieron cargar los planes.");
        const plansData = await plansRes.json();

        if (active) setPlans(plansData.plans ?? []);
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    async function loadUser() {
      try {
        const authRes = await fetch("/api/auth/me", { cache: "no-store" });
        const authData = authRes.ok ? await authRes.json() : null;
        if (active) setUser(authData?.user ?? null);
      } catch {
        if (active) setUser(null);
      }
    }

    void loadPlans();
    void loadUser();
    return () => {
      active = false;
    };
  }, [retry]);

  const currentTier = user?.subscriptionTier ?? (user ? "free" : "");
  const visiblePlans = plans.filter(
    (plan) => plan.priceCents === 0 || plan.billingInterval === billingInterval,
  );

  return (
    <main className={`${styles.page} min-h-svh overflow-x-clip bg-[#fff9f4] px-4 pb-20 pt-20 text-[#201816] sm:px-6 sm:pt-24 lg:px-10`}>
      <section className="mx-auto max-w-[1180px]">
        <header className={styles.intro}>
          <p className={styles.eyebrow}>Membresías</p>
          <h1 className="mt-3 font-serif text-[clamp(2.25rem,4.2vw,3.75rem)] font-bold leading-[1.08] tracking-[-0.035em]">
            Elige cómo quieres estudiar
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#695952] sm:text-base">
            Más obras, recursos y herramientas para tu música.
          </p>

          <div className={styles.billingWrap}>
            <div className={styles.billingSwitch} role="group" aria-label="Periodo de facturación">
              <button
                type="button"
                className={billingInterval === "month" ? styles.billingActive : styles.billingOption}
                aria-pressed={billingInterval === "month"}
                onClick={() => setBillingInterval("month")}
              >
                Mensual
              </button>
              <button
                type="button"
                className={billingInterval === "year" ? styles.billingActive : styles.billingOption}
                aria-pressed={billingInterval === "year"}
                onClick={() => setBillingInterval("year")}
              >
                Anual <span className={styles.savings}>Ahorra 20%</span>
              </button>
            </div>
            <p className={styles.billingHint} aria-live="polite">
              {billingInterval === "year" ? "Precio equivalente por mes; pago anual." : "Pago mes a mes."}
            </p>
          </div>
        </header>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5" aria-label="Cargando planes">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[410px] animate-pulse rounded-2xl border border-[#ead8ca] bg-white/75" />
            ))}
          </div>
        ) : loadError ? (
          <div className={styles.emptyState} role="status">
            <p>No pudimos cargar los planes.</p>
            <button type="button" onClick={() => setRetry((value) => value + 1)}>
              Intentar de nuevo
            </button>
          </div>
        ) : visiblePlans.length ? (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:items-stretch lg:gap-5">
            {visiblePlans.map((plan) => {
              const isHighlighted = plan.tier === "plus";
              const isAnnual = plan.billingInterval === "year" && plan.priceCents > 0;
              const isCurrent =
                Boolean(user) && currentTier === plan.tier && (!isAnnual || plan.priceCents === 0);
              const shownPrice = isAnnual ? Math.round(plan.priceCents / 12) : plan.priceCents;

              return (
                <article
                  key={`${plan.id}-${billingInterval}`}
                  className={`${styles.planCard} ${isHighlighted ? styles.featured : ""}`}
                  data-featured={isHighlighted}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={isHighlighted ? styles.featuredLabel : styles.planLabel}>
                      {isHighlighted ? "Más elegido" : plan.tier === "free" ? "Sin costo" : plan.name}
                    </span>
                    {isCurrent ? <span className={styles.currentPlan}>Tu plan</span> : null}
                  </div>

                  <h2 className="mt-5 font-serif text-3xl font-bold">{plan.name}</h2>
                  <p className={`${styles.planSummary} ${isHighlighted ? styles.featuredText : ""}`}>
                    {planSummaries[plan.tier] ?? plan.description}
                  </p>

                  <div className={`${styles.priceBlock} ${isHighlighted ? styles.featuredText : ""}`} aria-live="polite">
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <strong className="font-serif text-[clamp(1.75rem,7vw,2.2rem)] font-bold tabular-nums [overflow-wrap:anywhere]">
                        {formatPrice(shownPrice, plan.currency)}
                      </strong>
                      {plan.priceCents > 0 ? <span className="text-sm">/ mes</span> : null}
                    </div>
                    {isAnnual ? (
                      <p className={styles.annualTotal}>
                        {formatPrice(plan.priceCents, plan.currency)} al año
                      </p>
                    ) : null}
                  </div>

                  <ul className={`${styles.features} ${isHighlighted ? styles.featuredText : ""}`}>
                    {plan.features.map((feature) => (
                      <li key={feature}>
                        <CheckCircleOutlineRoundedIcon
                          fontSize="small"
                          className={isHighlighted ? "mt-0.5 shrink-0 text-[#f0b99b]" : "mt-0.5 shrink-0 text-[#8d3f21]"}
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-auto pt-7">
                    {plan.priceCents === 0 && isCurrent ? (
                      <Link href="/biblioteca" className={`${styles.cta} ${styles.outlineCta}`}>
                        Ir a mi biblioteca
                      </Link>
                    ) : plan.priceCents === 0 ? (
                      <Link
                        href={user ? "/biblioteca" : "/registro"}
                        className={`${styles.cta} ${isHighlighted ? styles.featuredCta : styles.outlineCta}`}
                      >
                        Empezar gratis
                      </Link>
                    ) : isCurrent ? (
                      <Link href="/biblioteca" className={`${styles.cta} ${styles.featuredCta}`}>
                        Ir a mi biblioteca
                      </Link>
                    ) : (
                      <Link
                        href={`/pago?tipo=plan&item=${encodeURIComponent(plan.id)}`}
                        className={`${styles.cta} ${isHighlighted ? styles.featuredCta : styles.darkCta}`}
                      >
                        Elegir {plan.name}
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className={styles.emptyState} role="status">
            No hay planes disponibles por ahora.
          </div>
        )}

        <section id="creador" className={styles.creatorCard}>
          <span className={styles.creatorIcon} aria-hidden="true">
            <LibraryMusicOutlinedIcon />
          </span>
          <div className="min-w-0 flex-1">
            <p className={styles.creatorEyebrow}>Modo creador</p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#201816]">
              Comparte tu música
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#5f514c]">
              Publicar obras no requiere una membresía. Solicita acceso al estudio para creadores.
            </p>
          </div>
          <Link
            href={user?.roles?.includes("creator") || user?.roles?.includes("admin") ? "/studio" : user ? "/mi-cuenta" : "/registro"}
            className={styles.creatorCta}
          >
            {user?.roles?.includes("creator") || user?.roles?.includes("admin")
              ? "Abrir estudio"
              : "Conocer el modo creador"}
          </Link>
        </section>

        <p className={styles.paymentNote}>
          <ShieldOutlinedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
          Precios en USD · Pagos de prueba, sin cargos ni activación.
        </p>
      </section>
    </main>
  );
}
