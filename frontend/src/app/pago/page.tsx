"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  commerce,
  eyebrow,
  money,
  panel,
  primary,
  secondary,
  states,
  when,
  type Ticket,
} from "@/lib/commerce";

type Quote = Pick<Ticket, "kind" | "item" | "title" | "amountCents" | "currency"> & { paypal: boolean };
const quoteUrl = (q: Quote | Ticket) => "/pago?tipo=" + q.kind + "&item=" + encodeURIComponent(q.item);
export default function Page() {
  return (
    <main className="min-h-screen bg-[#faf4ee] px-4 pb-20 pt-28 text-[#30201a]">
      <Suspense>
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
      if (active) setError(e.message);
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
      setError(e instanceof Error ? e.message : "Revisa tu conexión.");
    } finally {
      setBusy(false);
    }
  }
  const detail = quote || order;
  const pending = order?.status === "pending";
  const sandbox = order?.provider === "paypal-sandbox";
  return (
    <section className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className={eyebrow}>Contemporáneo · Pagos</p>
        <Link className="text-sm font-semibold text-[#8d3f21]" href={item || id ? "/pago" : "/mi-cuenta"}>
          {item || id ? "Ver historial" : "Mi cuenta"}
        </Link>
      </div>
      <h1 className="mb-6 mt-3 font-serif text-4xl font-bold">
        {history
          ? "Historial de pruebas"
          : order
            ? pending
              ? "Confirma la operación"
              : "Resultado de la prueba"
            : "Revisa tu pedido"}
      </h1>
      <div className="mb-5 rounded-xl border border-[#dfbc9e] bg-[#ffefdc] px-5 py-4 text-sm text-[#65391d]">
        <b>Entorno de prueba.</b> Puedes simular el pago sin cargos. Tu plan y el acceso a las obras seguirán igual.
      </div>
      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-900">
          {error}{" "}
          <Link className="underline" href="/pricing">
            Volver a planes
          </Link>
        </p>
      )}
      {!detail && !history && !error && <p role="status">Cargando…</p>}
      {history && (
        <div className={panel}>
          {!history.length && (
            <p className="py-5">
              Todavía no hay operaciones.{" "}
              <Link href="/pricing" className="font-semibold text-[#8d3f21]">
                Ver planes →
              </Link>
            </p>
          )}
          {history.map((t) => (
            <Link
              key={t.id}
              href={"/pago?orden=" + t.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efdfd3] py-4 last:border-0 hover:text-[#8d3f21]"
            >
              <div>
                <b>{t.title}</b>
                <p className="text-sm text-[#795a49]">
                  {when(t.createdAt)} · {states[t.status]}
                </p>
              </div>
              <b>{money(t.amountCents, t.currency)} →</b>
            </Link>
          ))}
        </div>
      )}
      {detail && (
        <div className={panel}>
          <p className={eyebrow}>
            {detail.kind === "plan" ? "Membresía · Simulación de un mes" : "Obra individual"}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-bold">{detail.title}</h2>
            <strong className="text-xl">{money(detail.amountCents, detail.currency)}</strong>
          </div>
          <hr className="my-6 border-[#efdfd3]" />
          {quote && (
            <fieldset disabled={busy} className="space-y-4">
              <legend className="text-lg font-semibold">Elige cómo probar el pago</legend>
              <p className="text-sm text-[#755b50]">
                Con el simulador podrás aprobar, rechazar o cancelar este pedido sin introducir datos
                bancarios.
              </p>
              <div className="flex flex-wrap gap-3">
                <button className={primary} onClick={() => submit("simulator")}>
                  Continuar con el simulador
                </button>
                {quote.paypal && (
                  <button className={secondary} onClick={() => submit("paypal-sandbox")}>
                    Abrir PayPal Sandbox ↗
                  </button>
                )}
              </div>
            </fieldset>
          )}
          {order && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-lg">{states[order.status]}</strong>
                <span className="text-sm">
                  {sandbox ? "PayPal Sandbox" : "Simulador"} · {when(order.createdAt)}
                </span>
              </div>
              <p className="mt-2 break-all text-sm text-[#785746]">Pedido {order.id}</p>
              {pending ? (
                <fieldset disabled={busy} className="mt-6 flex flex-wrap gap-3">
                  {sandbox && (
                    <p className="w-full text-sm">
                      {cancelled
                        ? "Saliste de PayPal. Confirma la cancelación de este pedido."
                        : "Si ya autorizaste el pago en PayPal Sandbox, confirma aquí para terminar la prueba."}
                    </p>
                  )}
                  {(!sandbox || !cancelled) && (
                    <button className={primary} onClick={() => submit("approve")}>
                      {sandbox ? "Confirmar en Sandbox" : "Simular aprobación"}
                    </button>
                  )}
                  {!sandbox && (
                    <button className={secondary} onClick={() => submit("decline")}>
                      Simular rechazo
                    </button>
                  )}
                  <button className={secondary} onClick={() => submit("cancel")}>
                    Cancelar pedido
                  </button>
                </fieldset>
              ) : (
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link className={primary} href={order.kind === "plan" ? "/pricing" : "/biblioteca"}>
                    Volver a {order.kind === "plan" ? "planes" : "la biblioteca"}
                  </Link>
                  <Link className={secondary} href={quoteUrl(order)}>
                    Nueva prueba
                  </Link>
                </div>
              )}
            </>
          )}
          {busy && (
            <p role="status" className="mt-4 text-sm">
              Procesando…
            </p>
          )}
        </div>
      )}
    </section>
  );
}
