export type Ticket = {
  id: string;
  title: string;
  provider: string;
  kind: string;
  item: string;
  amountCents: number;
  currency: string;
  createdAt: string;
  status: string;
  redirect?: string;
};
export type Concert = {
  id: string;
  title: string;
  presenter: string;
  startsAt: string;
  published: boolean;
  link?: string | null;
};
export const states: Record<string, string> = {
  pending: "Pendiente",
  approved: "Aprobado",
  declined: "Rechazado",
  cancelled: "Cancelado",
  expired: "Caducado",
  failed: "Error",
};
export const money = (cents: number, currency = "USD") =>
  new Intl.NumberFormat("es-PE", { style: "currency", currency, currencyDisplay: "code" }).format(
    cents / 100,
  );
export const when = (time: string) =>
  new Date(time).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" });
export async function commerce<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const r = await fetch("/api/economy/" + path, {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (r.status === 401)
    location.replace("/login?next=" + encodeURIComponent(location.pathname + location.search));
  const data = await r.json();
  if (!r.ok)
    throw Error(
      r.status === 403
        ? "Acceso restringido."
        : r.status >= 500
          ? "Servicio no disponible. Revisa el historial antes de reintentar."
          : data.message || data.error || "Revisa los datos.",
    );
  return data;
}
export const primary =
  "rounded-xl bg-[#8d3f21] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#703017] disabled:opacity-50";
export const secondary =
  "rounded-xl border border-[#e0c9b8] bg-white px-4 py-3 text-sm font-semibold text-[#77361c] hover:bg-[#fcf2eb] disabled:opacity-50";
export const panel = "rounded-2xl border border-[#ebd8c9] bg-[#fffdfb] p-5 shadow-sm sm:p-7";
export const eyebrow = "text-xs font-bold uppercase tracking-[0.16em] text-[#923f1d]";
