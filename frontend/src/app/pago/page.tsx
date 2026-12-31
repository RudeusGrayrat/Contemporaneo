"use client";

import { Cormorant_Garamond } from "next/font/google";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { commerce, money, states, when, type Ticket } from "@/lib/commerce";
import styles from "./pago.module.css";

const editorialSerif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-editorial",
});

type Quote = Pick<Ticket, "kind" | "item" | "title" | "amountCents" | "currency"> & {
  paypal: boolean;
};

const quoteUrl = (q: Quote | Ticket) =>
  "/pago?tipo=" + encodeURIComponent(q.kind) + "&item=" + encodeURIComponent(q.item);

function statusClass(status: string): string {
  switch (status) {
    case "approved":
      return styles.statusApproved;
    case "pending":
      return styles.statusPending;
    case "declined":
      return styles.statusDeclined;
    case "failed":
      return styles.statusFailed;
    case "expired":
      return styles.statusExpired;
    default:
      return styles.statusCancelled;
  }
}

export default function Page() {
  return (
    <main className={`${styles.page} ${editorialSerif.variable}`}>
      <Suspense fallback={<div className={styles.shell}><p className={styles.loadingState}>Cargando…</p></div>}>
        <Payment />
      </Suspense>
    </main>
  );
}

function Payment() {
  const params = useSearchParams();
  return (
    <Flow
      key={params.toString()}
      id={params.get("orden")}
      item={params.get("item")}
      kind={params.get("tipo")}
      cancelled={params.get("cancelado") === "1"}
    />
  );
}

function Flow({
  id,
  item,
  kind,
  cancelled,
}: {
  id: string | null;
  item: string | null;
  kind: string | null;
  cancelled: boolean;
}) {
  const [quote, setQuote] = useState<Quote>();
  const [order, setOrder] = useState<Ticket>();
  const [history, setHistory] = useState<Ticket[]>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (id) {
        const result = await commerce<Ticket>("checkout/" + encodeURIComponent(id));
        if (active) setOrder(result);
      } else if (item && kind) {
        const result = await commerce<Quote>(
          "checkout/quote/" + encodeURIComponent(kind) + "/" + encodeURIComponent(item),
        );
        if (active) setQuote(result);
      } else {
        const result = await commerce<Ticket[]>("checkout/history");
        if (active) setHistory(result);
      }
    }
    load().catch((e) => {
      if (active) setError(e instanceof Error ? e.message : "No se pudo cargar la operación.");
    });
    return () => {
      active = false;
    };
  }, [id, item, kind]);

  async function submit(action: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (quote) {
        const ticket = await commerce<Ticket>("checkout", "POST", {
          kind: quote.kind,
          item: quote.item,
          amountCents: quote.amountCents,
          provider: action,
        });
        window.location.assign(ticket.redirect || "/pago?orden=" + ticket.id);
      } else if (order) {
        setOrder(await commerce<Ticket>("checkout/" + order.id, "POST", { action }));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  const detail = quote || order;
  const pending = order?.status === "pending";
  const sandbox = order?.provider === "paypal-sandbox";

  return (
    <section className={styles.shell}>
      <div className={styles.topBar}>
        <p className={styles.eyebrow}>Contemporáneo · Simulador de pagos</p>
        <div className={styles.topLinks}>
          <Link className={styles.topLink} href="/pricing">
            Planes
          </Link>
          <Link className={styles.topLink} href={item || id ? "/pago" : "/mi-cuenta"}>
            {item || id ? "Ver historial" : "Mi cuenta"}
          </Link>
        </div>
      </div>

      <h1 className={styles.title}>
        {history
          ? "Historial de pruebas"
          : order
            ? pending
              ? "Confirma la operación"
              : "Resultado de la prueba"
            : "Revisa tu pedido"}
      </h1>
      <p className={styles.subtitle}>
        {history
          ? "Registro de operaciones simuladas y pruebas de Sandbox asociadas a tu cuenta."
          : order
            ? "Puedes consultar el estado de esta operación o iniciar una nueva simulación."
            : "Comprueba el detalle antes de elegir el entorno de simulación."}
      </p>

      <div className={styles.sandboxBanner} role="note">
        <span className={styles.sandboxBadge}>Modo prueba</span>
        <span>
          No se realiza ningún cargo real ni se solicitan datos bancarios. Puedes probar aprobaciones,
          rechazos y cancelaciones sin afectar tu plan ni el acceso a las obras.
        </span>
      </div>

      {error ? (
        <p role="alert" className={styles.errorBanner}>
          {error}
          <Link className={styles.errorLink} href="/pricing">
            Volver a planes
          </Link>
        </p>
      ) : null}

      {!detail && !history && !error ? (
        <div className={styles.card}>
          <p role="status" className={styles.loadingState}>
            Cargando información del pedido…
          </p>
        </div>
      ) : null}

      {history ? (
        <div className={styles.card}>
          {!history.length ? (
            <div className={styles.emptyState}>
              <p>Todavía no tienes operaciones de prueba registradas.</p>
              <div className="mt-4 flex justify-center">
                <Link href="/pricing" className={styles.primaryBtn}>
                  Ver planes disponibles
                </Link>
              </div>
            </div>
          ) : (
            <div className={styles.historyList}>
              {history.map((ticket) => (
                <Link
                  key={ticket.id}
                  href={"/pago?orden=" + encodeURIComponent(ticket.id)}
                  className={styles.historyRow}
                >
                  <div>
                    <strong className={styles.historyTitle}>{ticket.title}</strong>
                    <div className={styles.historyMeta}>
                      <span className={`${styles.statusBadge} ${statusClass(ticket.status)}`}>
                        {states[ticket.status] ?? ticket.status}
                      </span>
                      <span>{when(ticket.createdAt)}</span>
                      <span>· {ticket.provider === "paypal-sandbox" ? "PayPal Sandbox" : "Simulador"}</span>
                    </div>
                  </div>
                  <span className={styles.historyAmount}>
                    {money(ticket.amountCents, ticket.currency)} →
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {detail ? (
        <div className={styles.card}>
          <p className={styles.eyebrow}>
            {detail.kind === "plan" ? "Membresía · Simulación de un mes" : "Obra individual"}
          </p>
          <div className={styles.orderHeader}>
            <h2 className={styles.orderTitle}>{detail.title}</h2>
            <strong className={styles.orderAmount}>
              {money(detail.amountCents, detail.currency)}
            </strong>
          </div>

          <hr className={styles.divider} />

          {quote ? (
            <fieldset disabled={busy} className={styles.fieldset}>
              <legend className={styles.legend}>Elige cómo probar el pago</legend>
              <p className={styles.helperText}>
                Con el simulador local podrás aprobar, rechazar o cancelar este pedido al instante sin
                salir de Contemporáneo.
              </p>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={() => submit("simulator")}
                >
                  Continuar con el simulador
                </button>
                {quote.paypal ? (
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={() => submit("paypal-sandbox")}
                  >
                    Abrir PayPal Sandbox ↗
                  </button>
                ) : null}
              </div>
            </fieldset>
          ) : null}

          {order ? (
            <>
              <div className={styles.metaRow}>
                <span className={`${styles.statusBadge} ${statusClass(order.status)}`}>
                  {states[order.status] ?? order.status}
                </span>
                <span className={styles.metaText}>
                  {sandbox ? "PayPal Sandbox" : "Simulador local"} · {when(order.createdAt)}
                </span>
              </div>
              <p className={styles.orderId}>Pedido {order.id}</p>

              {pending ? (
                <fieldset disabled={busy} className={styles.fieldset}>
                  {sandbox ? (
                    <p className={`${styles.helperText} mt-4`}>
                      {cancelled
                        ? "Saliste de PayPal. Confirma la cancelación para cerrar este pedido."
                        : "Si ya autorizaste la operación en PayPal Sandbox, confirma aquí para finalizar la prueba."}
                    </p>
                  ) : null}
                  <div className={styles.actions}>
                    {(!sandbox || !cancelled) ? (
                      <button
                        type="button"
                        className={styles.primaryBtn}
                        onClick={() => submit("approve")}
                      >
                        {sandbox ? "Confirmar en Sandbox" : "Simular aprobación"}
                      </button>
                    ) : null}
                    {!sandbox ? (
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        onClick={() => submit("decline")}
                      >
                        Simular rechazo
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={() => submit("cancel")}
                    >
                      Cancelar pedido
                    </button>
                  </div>
                </fieldset>
              ) : (
                <div className={styles.actions}>
                  <Link
                    className={styles.primaryBtn}
                    href={order.kind === "plan" ? "/pricing" : "/biblioteca"}
                  >
                    Volver a {order.kind === "plan" ? "planes" : "la biblioteca"}
                  </Link>
                  <Link className={styles.secondaryBtn} href={quoteUrl(order)}>
                    Nueva prueba
                  </Link>
                </div>
              )}
            </>
          ) : null}

          {busy ? (
            <p role="status" className={styles.processing}>
              Procesando operación…
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
