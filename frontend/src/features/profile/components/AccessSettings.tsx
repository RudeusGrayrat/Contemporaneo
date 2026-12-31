"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./account.module.css";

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

  return (
    <section className={styles.panel}>
      <p className={styles.eyebrow}>Seguridad y facturación</p>
      <h2 className={styles.panelHeading}>Acceso y pagos</h2>
      <p className={styles.panelSub}>
        Administra tu verificación de correo, vinculación de Google, contraseña e historial de
        operaciones de prueba.
      </p>

      <div className={styles.securityActions}>
        {info?.emailVerified ? (
          <span className={styles.okPill}>✓ Correo verificado</span>
        ) : info?.mail ? (
          <button
            type="button"
            className={styles.outlineBtn}
            disabled={busy}
            onClick={verify}
          >
            Verificar correo
          </button>
        ) : null}

        {info?.google ? (
          info.googleLinked ? (
            <span className={styles.okPill}>✓ Google vinculado</span>
          ) : (
            // eslint-disable-next-line @next/next/no-html-link-for-pages
            <a
              className={styles.outlineBtn}
              href="/api/auth/google/start?link=1"
            >
              Vincular Google
            </a>
          )
        ) : null}

        <Link className={styles.outlineBtn} href="/pago">
          Historial de pagos
        </Link>

        {info?.isOwner ? (
          <Link className={styles.outlineBtn} href="/superadmin">
            Superadmin
          </Link>
        ) : null}
      </div>

      <details className={styles.passwordDetails}>
        <summary className={styles.passwordSummary}>Cambiar contraseña</summary>
        <form className={styles.passwordForm} onSubmit={changePassword}>
          {[
            ["currentPassword", "Contraseña actual"],
            ["password", "Contraseña nueva · mínimo 12 caracteres"],
            ["confirm", "Repite la contraseña nueva"],
          ].map(([name, label]) => (
            <label key={name} className={styles.fieldLabel}>
              {label}
              <input
                required
                type="password"
                autoComplete={name === "currentPassword" ? "current-password" : "new-password"}
                name={name}
                minLength={name === "currentPassword" ? 8 : 12}
                maxLength={256}
                className={styles.input}
              />
            </label>
          ))}
          <p className={styles.panelSub}>
            Al guardar, se cerrarán todas tus sesiones activas. Entra de nuevo con tu contraseña
            nueva.
          </p>
          <div>
            <button className={styles.primaryBtn} disabled={busy}>
              {busy ? "Guardando…" : "Guardar y cerrar sesiones"}
            </button>
          </div>
        </form>
      </details>

      {note ? (
        <p role="status" className={`${styles.statusSuccess} mt-4`}>
          {note}
        </p>
      ) : null}
    </section>
  );
}
