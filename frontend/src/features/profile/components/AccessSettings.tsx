"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function AccessSettings() {
  const [info, setInfo] = useState<{
    google: boolean;
    mail: boolean;
    emailVerified: boolean;
    isOwner: boolean;
    googleLinked: boolean;
  }>();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    Promise.all(
      ["/api/auth/me", "/api/auth/access/options"].map((path) =>
        fetch(path, { cache: "no-store" }).then((r) => r.json()),
      ),
    )
      .then(([session, options]) => {
        setInfo({ ...session.user, ...options });
        const state = new URLSearchParams(location.search).get("google");
        if (state)
          setNote(
            state === "linked"
              ? "Google vinculado."
              : "No pudimos vincular Google. Utiliza la misma dirección de correo e inténtalo otra vez.",
          );
      })
      .catch(() => setNote("No pudimos consultar los métodos de acceso."));
  }, []);
  async function verify() {
    setBusy(true);
    try {
      const res = await fetch("/api/auth/access/verify-request", { method: "POST", body: "{}" });
      setNote(
        res.ok
          ? "Revisa tu correo para confirmar tu dirección."
          : "No se pudo enviar el enlace. Inténtalo más tarde.",
      );
    } catch {
      setNote("Comprueba la conexión.");
    } finally {
      setBusy(false);
    }
  }
  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    if (values.get("password") !== values.get("confirm")) {
      setNote("Las contraseñas nuevas deben coincidir.");
      return;
    }
    setBusy(true);
    setNote("");
    try {
      const res = await fetch("/api/auth/access/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: values.get("currentPassword"),
          password: values.get("password"),
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setNote(data.message || "Vuelve a iniciar sesión y revisa la contraseña.");
        return;
      }
      form.reset();
      location.replace("/login?password=changed");
    } catch {
      setNote("No pudimos confirmar el cambio. Revisa tu conexión.");
    } finally {
      setBusy(false);
    }
  }
  const action = "rounded-xl border border-[#ddc5b3] px-4 py-2 hover:bg-[#fff7f2]";
  return (
    <section className="mt-6 rounded-2xl border border-[#ead8ca] bg-white p-5">
      <h2 className="font-serif text-xl font-bold">Acceso y pagos</h2>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-semibold text-[#8d3f21]">
        {info?.emailVerified ? (
          <span>Correo verificado</span>
        ) : (
          info?.mail && (
            <button type="button" className={action} disabled={busy} onClick={verify}>
              Verificar correo
            </button>
          )
        )}
        {info?.google &&
          (info.googleLinked ? (
            <span>Google vinculado</span>
          ) : (
            <button
              type="button"
              className={action}
              onClick={() => location.assign("/api/auth/google/start?link=1")}
            >
              Vincular Google
            </button>
          ))}
        <Link className={action} href="/pago">
          Historial de pagos
        </Link>
        {info?.isOwner && (
          <Link className={action} href="/superadmin">
            Superadmin
          </Link>
        )}
      </div>
      <details className="mt-4 border-t border-[#e4d7cc] pt-3">
        <summary className="cursor-pointer py-2 font-semibold text-[#8d3f21]">Cambiar contraseña</summary>
        <form className="mt-3 grid gap-4 text-sm" onSubmit={changePassword}>
          {[
            ["currentPassword", "Contraseña actual"],
            ["password", "Contraseña nueva · mínimo 12 caracteres"],
            ["confirm", "Repite la contraseña nueva"],
          ].map(([name, label]) => (
            <label key={name}>
              {label}
              <input
                required
                type="password"
                autoComplete={name === "currentPassword" ? "current-password" : "new-password"}
                name={name}
                minLength={name === "currentPassword" ? 8 : 12}
                maxLength={256}
                className="mt-2 block h-11 w-full rounded-lg border border-[#d8c3b3] px-3 text-base"
              />
            </label>
          ))}
          <p>Al guardar, se cerrarán todas tus sesiones. Entra de nuevo con tu contraseña nueva.</p>
          <button className="rounded-xl bg-[#8d3f21] px-5 py-3 font-semibold text-white" disabled={busy}>
            {busy ? "Guardando…" : "Guardar y cerrar sesiones"}
          </button>
        </form>
      </details>
      {note && (
        <p role="status" className="mt-3 text-sm">
          {note}
        </p>
      )}
    </section>
  );
}
