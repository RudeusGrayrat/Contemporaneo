"use client";

import AlternateEmailOutlinedIcon from "@mui/icons-material/AlternateEmailOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import MusicNoteOutlinedIcon from "@mui/icons-material/MusicNoteOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";

type AuthMode = "login" | "register";

type AuthUser = {
  id: string;
  displayName: string;
  email: string;
  username: string;
  roles: string[];
};

type AuthResponse = {
  user?: AuthUser;
  error?: string;
};

const fieldClass =
  "h-14 w-full rounded-lg border border-[#dfcabb] bg-white/55 pl-12 pr-12 text-[15px] text-[#271d19] outline-none transition placeholder:text-[#9a8c84] focus:border-[#9b4829] focus:bg-white focus:ring-2 focus:ring-[#9b4829]/10";

export default function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const payload = isRegister
      ? {
        displayName: String(formData.get("displayName") || ""),
        username: String(formData.get("username") || ""),
        email: String(formData.get("email") || ""),
        password: String(formData.get("password") || ""),
      }
      : {
        email: String(formData.get("email") || ""),
        password: String(formData.get("password") || ""),
      };

    try {
      const response = await fetch(`/api/auth/${isRegister ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      console.log("Login response:", response);
      const data = (await response.json()) as AuthResponse;
      if (!response.ok || !data.user) {
        setError(data.error || "No se pudo completar la accion.");
        return;
      }

      const requestedNext = searchParams.get("next");
      const destination = requestedNext || (data.user.roles.includes("admin") ? "/admin" : "/mi-cuenta");
      router.push(destination);
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor. Revisa que el backend este encendido.");
      console.error("Error connecting to backend server.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="grid max-h-screen bg-[#fbf6f1] lg:grid-cols-[48%_52%]">
      <div className="flex max-h-screen flex-col px-6 py-7 sm:px-12 lg:px-[clamp(3rem,7vw,7.5rem)] lg:py-10">
        <Link href="/" className="inline-flex w-fit items-center gap-4" aria-label="Volver al inicio">
          <span className="grid h-14 w-14 place-items-center rounded-full border border-[#a75534]/25 font-serif text-5xl leading-none text-[#9b4829]">
            C
          </span>
          <span>
            <strong className="block font-serif text-2xl leading-none sm:text-3xl">Contemporaneo</strong>
            <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9b4829] sm:text-xs">
              Musica clasica. Experiencia contemporanea.
            </span>
          </span>
        </Link>

        <div className="mx-auto flex w-full max-w-[500px] flex-1 flex-col justify-center ">
          <p className="text-sm font-bold uppercase tracking-[0.28em] text-[#914022]">
            {isRegister ? "Comienza tu recorrido" : "Bienvenido de nuevo"}
          </p>
          <h1 className="mt-5 font-serif text-5xl font-bold leading-none sm:text-6xl">
            {isRegister ? "Crea tu cuenta" : "Inicia sesion"}
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-[#5f514c]">
            {isRegister
              ? "Crea tu perfil para guardar obras, comentar y construir tu propia biblioteca musical."
              : "Accede a tu cuenta para continuar disfrutando de la mejor musica clasica."}
          </p>

          <div className="my-8 flex max-w-[235px] items-center text-[#a75534]">
            <span className="h-px flex-1 bg-[#dfcabb]" />
            <span className="mx-2 text-xs">&#10022;</span>
            <span className="h-px flex-1 bg-[#dfcabb]" />
          </div>

          <div className="mb-7 grid grid-cols-2 rounded-lg border border-[#eadbd0] bg-[#f4ebe4] p-1">
            <Link href="/login" className={`rounded-md px-4 py-2.5 text-center text-sm font-semibold transition ${!isRegister ? "bg-white text-[#8d3f21] shadow-sm" : "text-[#6f625b]"}`}>
              Iniciar sesion
            </Link>
            <Link href="/registro" className={`rounded-md px-4 py-2.5 text-center text-sm font-semibold transition ${isRegister ? "bg-white text-[#8d3f21] shadow-sm" : "text-[#6f625b]"}`}>
              Registro
            </Link>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            {isRegister ? (
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Nombre artistico
                  <span className="relative mt-2 block">
                    <PersonOutlineOutlinedIcon className="absolute left-4 top-1/2 z-10 -translate-y-1/2 text-[#9b4829]" fontSize="small" />
                    <input className={fieldClass} name="displayName" placeholder="Tu nombre" autoComplete="name" required />
                  </span>
                </label>
                <label className="block text-sm font-semibold">
                  Usuario publico
                  <span className="relative mt-2 block">
                    <AlternateEmailOutlinedIcon className="absolute left-4 top-1/2 z-10 -translate-y-1/2 text-[#9b4829]" fontSize="small" />
                    <input className={fieldClass} name="username" placeholder="usuario" autoComplete="username" required />
                  </span>
                </label>
              </div>
            ) : null}

            <label className="block text-sm font-semibold">
              Correo electronico
              <span className="relative mt-2 block">
                <EmailOutlinedIcon className="absolute left-4 top-1/2 z-10 -translate-y-1/2 text-[#9b4829]" fontSize="small" />
                <input className={fieldClass} name="email" placeholder="tu@email.com" type="email" autoComplete="email" required />
              </span>
            </label>

            <label className="block text-sm font-semibold">
              Contrasena
              <span className="relative mt-2 block">
                <LockOutlinedIcon className="absolute left-4 top-1/2 z-10 -translate-y-1/2 text-[#9b4829]" fontSize="small" />
                <input className={fieldClass} name="password" placeholder="Minimo 8 caracteres" type={showPassword ? "text" : "password"} minLength={8} autoComplete={isRegister ? "new-password" : "current-password"} required />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#675b55]" aria-label={showPassword ? "Ocultar contrasena" : "Mostrar contrasena"}>
                  {showPassword ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
                </button>
              </span>
            </label>

            <div className="flex items-center justify-between gap-4 text-sm text-[#62554e]">
              <label className="flex items-center gap-3">
                <input type="checkbox" className="h-5 w-5 rounded border-[#c99a82] accent-[#8d3f21]" />
                {isRegister ? "Acepto los terminos" : "Recordarme"}
              </label>
              {!isRegister ? <button type="button" className="font-medium text-[#8d3f21] underline underline-offset-4">Olvidaste tu contrasena?</button> : null}
            </div>

            {error ? <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

            <button className="h-14 w-full rounded-lg bg-[#8d3f21] px-5 text-base font-bold text-white shadow-lg shadow-[#8d3f21]/15 transition hover:bg-[#733217] disabled:cursor-not-allowed disabled:opacity-60" disabled={isSubmitting}>
              {isSubmitting ? "Procesando..." : isRegister ? "Crear cuenta" : "Iniciar sesion"}
            </button>
          </form>

          <div className="my-7 flex items-center gap-4 text-sm text-[#756861]">
            <span className="h-px flex-1 bg-[#e3d5ca]" />
            o continua con
            <span className="h-px flex-1 bg-[#e3d5ca]" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button type="button" className="h-13 rounded-lg border border-[#e1d2c7] bg-white/55 py-3.5 font-semibold transition hover:bg-white">
              <span className="mr-2 font-bold text-[#4285f4]">G</span> Google
            </button>
            <button type="button" className="h-13 rounded-lg border border-[#e1d2c7] bg-white/55 py-3.5 font-semibold transition hover:bg-white">
              <span className="mr-2 text-lg">&#63743;</span> Apple
            </button>
          </div>

          <p className="mt-8 flex items-center justify-center gap-2 text-xs text-[#746861]">
            <ShieldOutlinedIcon fontSize="small" /> Acceso seguro y cifrado
          </p>
        </div>
      </div>

      <aside className="relative hidden min-h-screen overflow-hidden lg:block">
        <Image src="/violin_contemporaneo.png" alt="Violonchelo de madera bajo una luz calida" fill priority sizes="52vw" className="object-cover object-[63%_50%]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(32,14,8,0.05),rgba(20,8,3,0.18))]" />
        <div className="absolute bottom-9 right-9 w-[340px] rounded-lg border border-white/20 bg-[#21130d]/80 p-7 text-white shadow-2xl backdrop-blur-md">
          <div className="flex gap-5">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full border border-[#bd6947]/60 text-[#e6845f]">
              <MusicNoteOutlinedIcon />
            </span>
            <div>
              <h2 className="font-serif text-xl font-bold">La musica clasica te espera.</h2>
              <p className="mt-3 text-sm leading-6 text-white/75">Explora, aprende y vive la musica como nunca antes.</p>
            </div>
          </div>
          <div className="mt-6 flex gap-5 pl-20">
            <span className="h-3 w-3 rounded-full bg-[#e6845f]" />
            <span className="h-3 w-3 rounded-full bg-white/20" />
            <span className="h-3 w-3 rounded-full bg-white/20" />
          </div>
        </div>
      </aside>
    </section>
  );
}