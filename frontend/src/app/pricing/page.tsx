"use client";

import { Cormorant_Garamond } from "next/font/google";
import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./pricing.module.css";

const editorialSerif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-editorial",
});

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

const planBadges: Record<string, string> = {
  free: "Sin costo",
  plus: "Más elegido",
  pro: "Avanzado",
};

const planSummaries: Record<string, string> = {
  free: "Para comenzar a tu propio ritmo.",
  plus: "Todas las herramientas para tu práctica diaria.",
  pro: "Herramientas avanzadas para estudiar y crear.",
};

const featureCopyMap: Record<string, string> = {
  "Previews publicos": "Previews públicos de partituras",
  "Reproduccion gratuita": "Reproducción básica y metrónomo",
  "Descargas gratuitas seleccionadas": "Descargas gratuitas seleccionadas",
  "Reproduccion premium": "Reproducción premium ilimitada",
  "Descargas premium": "Descargas completas de partituras",
  "Comentarios": "Comentarios y notas en comunidad",
  "Colecciones personales": "Colecciones y favoritos guardados",
  "Todo Plus": "Todo lo incluido en Plus",
  "Herramientas avanzadas": "Herramientas avanzadas de estudio",
  "Solicitudes prioritarias": "Solicitudes prioritarias de obras",
  "Mayor limite de descargas": "Mayor límite de descargas",
};

const tierSupplementalFeatures: Record<string, string[]> = {
  free: ["Acceso a la comunidad musical", "Guardado de obras favoritas"],
  plus: ["Acceso completo a partituras vivas", "Loops A–B y progreso sincronizado"],
  pro: ["Prioridad en sesiones y repertorio", "Soporte editorial preferente"],
};

function normalizeFeatures(tier: string, rawFeatures: string[]): string[] {
  const mapped = rawFeatures.map((item) => featureCopyMap[item.trim()] ?? item);
  const extras = tierSupplementalFeatures[tier] ?? [];
  const combined = [...mapped];
  for (const extra of extras) {
    if (!combined.some((existing) => existing.toLowerCase() === extra.toLowerCase())) {
      combined.push(extra);
    }
  }
  return combined;
}

function formatEditorialPrice(cents: number, currency: string): string {
  const code = (currency || "USD").toUpperCase();
  if (cents <= 0) return `${code} 0`;
  const amount = cents / 100;
  const hasDecimals = cents % 100 !== 0;
  const formattedNumber = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${code} ${formattedNumber}`;
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={styles.checkIcon}
    >
      <path
        d="M3.25 8.5L6.5 11.75L12.75 4.75"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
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

  const isCreatorOrAdmin = Boolean(
    user?.roles?.includes("creator") || user?.roles?.includes("admin"),
  );

  return (
    <main className={`${styles.page} ${editorialSerif.variable} px-4 pb-20 pt-24 sm:px-6 sm:pt-28 lg:px-10`}>
      <section className={styles.shell}>
        <header className={styles.intro}>
          <p className={styles.eyebrow}>Membresías</p>
          <h1 className={styles.title}>Elige tu plan de estudio</h1>
          <p className={styles.subtitle}>
            Todo lo que necesitas para aprender y disfrutar de la música clásica.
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
                Anual <span className={styles.savingsText}>(Ahorra 20%)</span>
              </button>
            </div>
          </div>
        </header>

        {loading ? (
          <div className={styles.grid} aria-label="Cargando planes">
            {[1, 2, 3].map((item) => (
              <div key={item} className={styles.skeletonCard} />
            ))}
          </div>
        ) : loadError ? (
          <div className={styles.emptyState} role="status">
            <p>No pudimos cargar los planes de estudio en este momento.</p>
            <button
              type="button"
              className={styles.retryBtn}
              onClick={() => setRetry((value) => value + 1)}
            >
              Intentar de nuevo
            </button>
          </div>
        ) : visiblePlans.length ? (
          <div className={styles.grid}>
            {visiblePlans.map((plan) => {
              const isHighlighted = plan.tier === "plus";
              const isAnnual = plan.billingInterval === "year" && plan.priceCents > 0;
              const isCurrent =
                Boolean(user) && currentTier === plan.tier && (!isAnnual || plan.priceCents === 0);
              const monthlyEquivalentCents = isAnnual
                ? Math.round(plan.priceCents / 12)
                : plan.priceCents;
              const badgeText = planBadges[plan.tier] ?? plan.name;
              const features = normalizeFeatures(plan.tier, plan.features);

              return (
                <article
                  key={`${plan.id}-${billingInterval}`}
                  className={`${styles.planCard} ${isHighlighted ? styles.featured : ""}`}
                  data-featured={isHighlighted}
                >
                  <div className={styles.badgeRow}>
                    <span className={isHighlighted ? styles.featuredBadge : styles.planBadge}>
                      {badgeText}
                    </span>
                    {isCurrent ? <span className={styles.currentBadge}>Tu plan</span> : null}
                  </div>

                  <h2 className={styles.planName}>{plan.name}</h2>

                  <div className={styles.priceBlock} aria-live="polite">
                    <div className={styles.priceLine}>
                      <strong className={styles.priceValue}>
                        {formatEditorialPrice(monthlyEquivalentCents, plan.currency)}
                      </strong>
                      <span className={styles.pricePeriod}>/ mes</span>
                    </div>
                    {billingInterval === "year" ? (
                      <p className={styles.annualNote}>
                        {isAnnual
                          ? `Facturación anual de ${formatEditorialPrice(plan.priceCents, plan.currency)}`
                          : "Acceso gratuito todo el año"}
                      </p>
                    ) : null}
                  </div>

                  <p className={styles.planSummary}>
                    {planSummaries[plan.tier] ?? plan.description}
                  </p>

                  <div className={styles.ctaWrap}>
                    {plan.priceCents === 0 && isCurrent ? (
                      <Link href="/biblioteca" className={`${styles.cta} ${styles.outlineCta}`}>
                        Ir a mi biblioteca
                      </Link>
                    ) : plan.priceCents === 0 ? (
                      <Link
                        href={user ? "/biblioteca" : "/registro"}
                        className={`${styles.cta} ${styles.outlineCta}`}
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

                  <ul className={styles.features}>
                    {features.map((feature) => (
                      <li key={feature} className={styles.featureItem}>
                        <CheckIcon />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        ) : (
          <div className={styles.emptyState} role="status">
            No hay planes disponibles por ahora.
          </div>
        )}

        <p className={styles.trustRow}>
          <span>Cancela cuando quieras</span>
          <span className={styles.trustDot} aria-hidden="true">•</span>
          <span>Acceso inmediato al repertorio</span>
          <span className={styles.trustDot} aria-hidden="true">•</span>
          <span>Entorno de prueba sin cargos reales</span>
        </p>

        <section id="creador" className={styles.creatorStrip} aria-label="Programa para creadores">
          <div className={styles.creatorCopy}>
            <span className={styles.creatorTag}>Modo creador</span>
            <span>
              Publicar tus obras y arreglos en Contemporáneo no requiere pagar una membresía.
            </span>
          </div>
          <Link
            href={isCreatorOrAdmin ? "/studio" : user ? "/mi-cuenta" : "/registro"}
            className={styles.creatorLink}
          >
            {isCreatorOrAdmin ? "Abrir Creator Studio →" : "Solicitar acceso de creador →"}
          </Link>
        </section>
      </section>
    </main>
  );
}
