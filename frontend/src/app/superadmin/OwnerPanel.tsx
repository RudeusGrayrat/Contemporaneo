"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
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
  type Concert,
} from "@/lib/commerce";

type Person = { username: string };
type Sale = {
  id: string;
  createdAt: string;
  amountCents: number;
  creatorShareCents: number;
  platformFeeCents: number;
  buyer: Person;
  work: { title: string };
};
type Dashboard = {
  plans: { name: string; code: string; priceCents: number; isActive: boolean }[];
  works: { slug: string; title: string; priceCents: number }[];
  gifts: { id: string; user: Person; plan: { name: string }; currentPeriodEnd: string }[];
  events: Concert[];
  orders: (Ticket & { buyer: Person })[];
  paid: {
    _count: number;
    _sum: { amountCents: number | null; creatorShareCents: number | null; platformFeeCents: number | null };
  };
  sales: Sale[];
  tests: number;
  history: {
    id: string;
    createdAt: string;
    action: string;
    targetId: string;
    metadata?: { title?: string; username?: string; priceCents?: number };
  }[];
};
const tabs = ["Facturación", "Planes y precios", "Regalos", "Eventos", "Actividad"];
const actions: Record<string, string> = {
  "owner.plan": "Plan actualizado",
  "owner.price": "Precio actualizado",
  "owner.gift": "Regalo enviado",
  "owner.revoke": "Regalo revocado",
  "owner.event": "Evento guardado",
};
const input =
  "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-[#d9c5b7] bg-white px-3 py-2 text-base font-normal text-[#30201a] focus:outline-[#8d3f21]";
const row = "flex flex-wrap items-center justify-between gap-3 border-b border-[#efdfd3] py-4 last:border-0";
function localTime(t: string) {
  const d = new Date(t);
  return new Date(d.getTime() - 60000 * d.getTimezoneOffset()).toISOString().slice(0, 16);
}
function download(sales: Sale[]) {
  const rows = [
    ["Fecha UTC", "Pedido", "Usuario", "Obra", "Bruto USD", "Creador USD", "Plataforma USD"],
    ...sales.map((s) => [
      s.createdAt,
      s.id,
      s.buyer.username,
      s.work.title,
      ...[s.amountCents, s.creatorShareCents, s.platformFeeCents].map((v) => (v / 100).toFixed(2)),
    ]),
  ];
  const csv = rows
    .map((r) =>
      r.map((v) => '"' + (/^[\s=+@-]/.test(v) ? "'" : "") + v.replaceAll('"', '""') + '"').join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
  a.download = "ventas-obras-usd.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export default function OwnerPanel() {
  const [data, setData] = useState<Dashboard>();
  const [tab, setTab] = useState(0);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Concert>();
  useEffect(() => {
    commerce<Dashboard>("owner")
      .then(setData)
      .catch((e) => setNotice(e.message));
  }, []);
  async function save(path: string, payload: object, create = false) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      await commerce("owner/" + path, create ? "POST" : "PATCH", payload);
      setNotice("Cambios guardados.");
      try {
        setData(await commerce<Dashboard>("owner"));
      } catch {
        setNotice("Cambios guardados. Recarga para verlos.");
      }
      return true;
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setBusy(false);
    }
  }
  function priceForm(key: string, name: string, price: number, active?: boolean) {
    function submit(e: FormEvent<HTMLFormElement>) {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const cents = Math.round(Number(f.get("price")) * 100);
      const isActive = f.has("active");
      if (
        confirm(
          name +
            " · " +
            money(cents) +
            (active !== undefined && !isActive ? " · Se retirará de la página de planes." : "") +
            " ¿Guardar cambios?",
        )
      )
        void save(key, { priceCents: cents, ...(active !== undefined ? { isActive } : {}) });
    }
    return (
      <form key={key + price + active} className={row} onSubmit={submit}>
        <b className="min-w-36 flex-1 text-base">{name}</b>
        {active !== undefined && (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="active"
              className="size-5 accent-[#8d3f21]"
              defaultChecked={active}
            />
            Disponible
          </label>
        )}
        <label className="w-32">
          Precio en USD
          <input
            name="price"
            className={input}
            type="number"
            min="0.50"
            max="10000"
            step="0.01"
            required
            defaultValue={(price / 100).toFixed(2)}
          />
        </label>
        <button className={secondary} disabled={busy}>
          Guardar
        </button>
      </form>
    );
  }
  async function gift(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const recipient = String(f.get("recipient")).trim(),
      days = Number(f.get("days")),
      tier = f.get("tier");
    if (
      confirm("¿Regalar " + tier + " a " + recipient + " por " + days + " días sin cobrar?") &&
      (await save("gifts", { recipient, tier, days }, true))
    )
      form.reset();
  }
  async function concert(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const values = {
      title: f.get("title"),
      presenter: f.get("presenter"),
      link: f.get("link") || undefined,
      startsAt: new Date(String(f.get("startsAt"))).toISOString(),
      published: f.has("published"),
    };
    if (await save(editing ? "events/" + editing.id : "events", values, !editing)) {
      setEditing(undefined);
      form.reset();
    }
  }
  const totals = data?.paid._sum;
  return (
    <main className="min-h-screen bg-[#faf4ee] px-4 pb-24 pt-28 text-sm text-[#35241b]">
      <div className="mx-auto max-w-5xl space-y-6">
        <header>
          <p className={eyebrow}>Contemporáneo · Propietario</p>
          <h1 className="mt-3 font-serif text-4xl font-bold">Superadmin</h1>
        </header>
        {data && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [data.paid._count + " ventas de obras", money(totals?.amountCents || 0)],
              ["Para creadores", money(totals?.creatorShareCents || 0)],
              ["Para la plataforma", money(totals?.platformFeeCents || 0)],
              ["Pedidos de prueba", data.tests],
            ].map(([k, v], i) => (
              <div
                key={k}
                className={
                  "rounded-2xl p-5 " +
                  (i === 0 ? "bg-[#462719] text-white" : "border border-[#ecd8c9] bg-white")
                }
              >
                <p>{k}</p>
                <strong className="mt-2 block break-words font-serif text-xl">{v}</strong>
              </div>
            ))}
          </div>
        )}
        <nav aria-label="Gestión" className="flex flex-wrap gap-2">
          {tabs.map((t, i) => (
            <button
              key={t}
              aria-pressed={tab === i}
              className={tab === i ? primary : secondary}
              onClick={() => {
                setTab(i);
                setNotice("");
              }}
            >
              {t}
            </button>
          ))}
        </nav>
        {(notice || busy || !data) && (
          <p role="status" className="sticky top-24 z-10 rounded-xl bg-[#f6e4d5] p-4 font-semibold">
            {busy ? "Guardando…" : notice || "Consultando datos…"}
          </p>
        )}
        {data && (
          <section className={panel}>
            <h2 className="mb-4 font-serif text-2xl font-bold">{tabs[tab]}</h2>
            {tab === 0 && (
              <>
                <p>
                  Ventas de obras pagadas en USD. Los regalos y las simulaciones se excluyen de las ventas.
                  Este informe no emite comprobantes fiscales.
                </p>
                {data.sales.length ? (
                  <>
                    <button className={secondary + " mt-4"} onClick={() => download(data.sales)}>
                      Exportar ventas recientes en CSV ({data.sales.length})
                    </button>
                    {data.sales.map((s) => (
                      <div key={s.id} className={row}>
                        <span>
                          {when(s.createdAt)} · {s.work.title} · @{s.buyer.username}
                        </span>
                        <b>{money(s.amountCents)}</b>
                      </div>
                    ))}
                  </>
                ) : (
                  <p className="py-5 font-semibold">Todavía no hay ventas reales.</p>
                )}
                <h3 className={eyebrow + " mt-6"}>Últimas pruebas</h3>
                {!data.orders.length && (
                  <p className="mt-3">
                    Puedes simular un pedido desde{" "}
                    <Link className="underline" href="/pricing">
                      Planes
                    </Link>
                    .
                  </p>
                )}
                {data.orders.map((o) => (
                  <div key={o.id} className={row}>
                    <div>
                      <b>
                        {o.title} · @{o.buyer.username}
                      </b>
                      <p>
                        {when(o.createdAt)} · {o.provider === "simulator" ? "Simulador" : "PayPal Sandbox"}
                      </p>
                      <small className="break-all">{o.id}</small>
                    </div>
                    <span>
                      {states[o.status]} · {money(o.amountCents, o.currency)}
                    </span>
                  </div>
                ))}
              </>
            )}
            {tab === 1 && (
              <>
                <p>El plan gratuito permanece visible. Los cambios se aplican a nuevos pedidos.</p>
                {data.plans
                  .filter((p) => ["plus", "pro"].includes(p.code))
                  .map((p) => priceForm("plans/" + p.code, p.name, p.priceCents, p.isActive))}
                <h3 className={eyebrow + " mt-7"}>Obras de pago publicadas</h3>
                {!data.works.length && <p className="mt-3">Sin obras de pago.</p>}
                {data.works.map((w) =>
                  priceForm("works/" + encodeURIComponent(w.slug), w.title, w.priceCents),
                )}
              </>
            )}
            {tab === 2 && (
              <>
                <p>
                  El acceso es real, caduca automáticamente y se puede revocar. La persona recibirá un aviso
                  en su cuenta.
                </p>
                <form onSubmit={gift} className="my-6 grid items-end gap-4 sm:grid-cols-[2fr_1fr_1fr_auto]">
                  <label>
                    Usuario o correo
                    <input name="recipient" required minLength={2} className={input} />
                  </label>
                  <label>
                    Plan
                    <select name="tier" required className={input}>
                      {data.plans
                        .filter((p) => p.isActive && p.priceCents)
                        .map((p) => (
                          <option key={p.code} value={p.code}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    Días
                    <input
                      className={input}
                      name="days"
                      required
                      min={1}
                      max={366}
                      type="number"
                      defaultValue={30}
                    />
                  </label>
                  <button className={primary} disabled={busy}>
                    Regalar acceso
                  </button>
                </form>
                <h3 className={eyebrow}>Regalos vigentes · {data.gifts.length}</h3>
                {data.gifts.map((g) => (
                  <div key={g.id} className={row}>
                    <span>
                      @{g.user.username} · {g.plan.name} hasta {when(g.currentPeriodEnd)}
                    </span>
                    <button
                      disabled={busy}
                      className={secondary}
                      onClick={() => {
                        if (confirm("¿Revocar el regalo de " + g.user.username + "?"))
                          void save("gifts/" + g.id, {});
                      }}
                    >
                      Revocar
                    </button>
                  </div>
                ))}
              </>
            )}
            {tab === 3 && (
              <>
                <p>
                  Horario de tu dispositivo · {Intl.DateTimeFormat().resolvedOptions().timeZone}. Al publicar,
                  el enlace será público en{" "}
                  <Link href="/conciertos" className="underline">
                    Conciertos
                  </Link>
                  .
                </p>
                <form
                  key={editing?.id || "new"}
                  className="my-6 grid min-w-0 gap-4 sm:grid-cols-2"
                  onSubmit={concert}
                >
                  <label>
                    Nombre del evento
                    <input
                      className={input}
                      required
                      name="title"
                      minLength={2}
                      maxLength={120}
                      defaultValue={editing?.title}
                    />
                  </label>
                  <label>
                    Intérprete o anfitrión
                    <input
                      className={input}
                      name="presenter"
                      minLength={2}
                      maxLength={100}
                      required
                      defaultValue={editing?.presenter}
                    />
                  </label>
                  <label className="min-w-0">
                    Fecha y hora
                    <input
                      className={input}
                      type="datetime-local"
                      required
                      name="startsAt"
                      defaultValue={editing ? localTime(editing.startsAt) : undefined}
                    />
                  </label>
                  <label>
                    Enlace público opcional
                    <input
                      className={input}
                      type="url"
                      placeholder="https://"
                      pattern="https://.+"
                      name="link"
                      defaultValue={editing?.link || ""}
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      name="published"
                      className="size-5 accent-[#8d3f21]"
                      defaultChecked={editing?.published}
                    />
                    Publicar en Conciertos
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button className={primary} disabled={busy}>
                      {editing ? "Guardar evento" : "Crear evento"}
                    </button>
                    {editing && (
                      <button type="button" className={secondary} onClick={() => setEditing(undefined)}>
                        Cancelar
                      </button>
                    )}
                  </div>
                </form>
                {data.events.map((ev) => (
                  <div key={ev.id} className={row}>
                    <div>
                      <b>{ev.title}</b> · {ev.published ? "Publicado" : "Borrador"}
                      <p>
                        {when(ev.startsAt)} · {ev.presenter}
                      </p>
                    </div>
                    <button
                      className={secondary}
                      onClick={() => {
                        setEditing(ev);
                        setNotice("");
                      }}
                    >
                      Editar
                    </button>
                  </div>
                ))}
              </>
            )}
            {tab === 4 && (
              <>
                {!data.history.length && <p>Todavía no hay cambios.</p>}
                {data.history.map((h) => (
                  <div key={h.id} className={row}>
                    <span className="break-all">
                      {actions[h.action]} · {h.metadata?.title || h.metadata?.username || h.targetId}
                      {h.metadata?.priceCents ? " · " + money(h.metadata.priceCents) : ""}
                    </span>
                    <time>{when(h.createdAt)}</time>
                  </div>
                ))}
              </>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
