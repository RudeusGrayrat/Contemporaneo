"use client";
import Link from "next/link";
import { useState, Suspense, FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import BrandLogo from "@/app/_components/Brand/BrandLogo";

export default function Access() {
  return (
    <Suspense>
      <AccessForm />
    </Suspense>
  );
}
function AccessForm() {
  const type = useSearchParams().get("accion");
  const action = type === "verificar" ? "verify" : type === "restablecer" ? "reset" : "forgot";
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [done, setDone] = useState(false);
  const label =
    action === "verify" ? "Verificar mi correo" : action === "reset" ? "Guardar contraseña" : "Enviar enlace";
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const values = new FormData(e.currentTarget);
    const token = location.hash.slice(1);
    try {
      if (action === "reset" && values.get("password") !== values.get("confirm"))
        throw Error("Las contraseñas deben coincidir.");
      if (action !== "forgot" && !token) throw Error("Abre el enlace que recibiste por correo.");
      const body =
        action === "forgot"
          ? { email: values.get("email") }
          : { token, ...(action === "reset" ? { password: values.get("password") } : {}) };
      const res = await fetch("/api/auth/access/" + action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.message || "No se pudo completar. Solicita un nuevo enlace.");
      setDone(true);
      history.replaceState(null, "", location.pathname);
      setMessage(
        action === "forgot"
          ? "Si el correo está registrado, recibirás un enlace válido durante 30 minutos."
          : action === "reset"
            ? "Contraseña actualizada. Vuelve a iniciar sesión."
            : "Correo verificado.",
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }
  const field = "w-full rounded-xl border border-[#dec9ba] bg-white px-4 py-3";
  return (
    <main className="grid min-h-screen place-items-center bg-[#f8efe6] px-5 py-28 text-[#33241e]">
      <div className="w-full max-w-md rounded-3xl border border-[#e4d5c8] bg-[#fffdf9] p-8 shadow-lg">
        <BrandLogo />
        <h1 className="my-6 font-serif text-3xl">
          {action === "verify"
            ? "Confirma tu correo"
            : action === "reset"
              ? "Nueva contraseña"
              : "Recupera tu cuenta"}
        </h1>
        {!done && action && (
          <form className="space-y-4" onSubmit={send}>
            {action === "forgot" ? (
              <label className="block">
                Correo de tu cuenta
                <input className={field} type="email" name="email" autoComplete="email" required />
              </label>
            ) : action === "reset" ? (
              ["password", "confirm"].map((k, i) => (
                <label key={k} className="block">
                  {i ? "Repítela" : "Contraseña de al menos 8 caracteres"}
                  <input
                    className={field}
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={256}
                    name={k}
                    required
                  />
                </label>
              ))
            ) : (
              <p>Confirma que este correo te pertenece.</p>
            )}
            <button disabled={busy} className="w-full rounded-xl bg-[#8d3f21] py-3 font-bold text-white">
              {busy ? "Un momento…" : label}
            </button>
          </form>
        )}
        {message && (
          <p role="status" className="mt-5 rounded-xl bg-[#f9eee6] p-4 text-sm">
            {message}
          </p>
        )}
        <Link
          className="mt-5 inline-block font-semibold text-[#8d3f21]"
          href={action === "verify" ? "/mi-cuenta" : "/login"}
        >
          {action === "verify" ? "Mi cuenta" : "Volver al inicio de sesión"}
        </Link>
      </div>
    </main>
  );
}
