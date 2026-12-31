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
import {returnPath} from "@/lib/returnPath";
import { FormEvent, useEffect, useState } from "react";
import BrandLogo from "@/app/_components/Brand/BrandLogo";

type AuthMode = "login" | "register";

type AuthUser = {
  isOwner?: boolean;
  id: string;
  displayName: string;
  email: string;
  username: string;
  roles: string[];
};

type AuthResponse = {
  user?: AuthUser;
  error?: string;
  message?: string;
};

const fieldClass =
  "h-14 w-full rounded-lg border border-[#dfcabb] bg-white/55 pl-12 pr-12 text-[15px] text-[#271d19] outline-none transition placeholder:text-[#9a8c84] focus:border-[#9b4829] focus:bg-white focus:ring-2 focus:ring-[#9b4829]/10";

export default function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState("");
  const [options,setOptions]=useState({google:false,mail:false});
  useEffect(()=>{fetch("/api/auth/access/options").then(r=>r.json()).then(setOptions).catch(()=>{})},[]);
  const google = searchParams.get("google");
  const googleNote = google==="conflict"?"Ya existe una cuenta con ese correo. Entra con tu contraseña y vincula Google en Mi cuenta.":google==="cancelled"?"Acceso con Google cancelado.":google?"No pudimos confirmar tu acceso. Vuelve a intentarlo.":"";
  const suffix=searchParams.get("next")?"?next="+encodeURIComponent(returnPath(searchParams.get("next"))):"";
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
        experienceLevel: String(formData.get("experienceLevel") || "beginner"),
      }
      : {
        email: String(formData.get("email") || ""),
        password: String(formData.get("password") || ""),
      };

    try {
      const response = await fetch(`/api/auth/${isRegister ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isRegister ? payload : {...payload,remember:formData.has("remember")}),
      });
      const data = (await response.json()) as AuthResponse;
      if (!response.ok || !data.user) {
        setError(data.message || data.error || "No se pudo completar la acción.");
        return;
      }

      const requestedNext = searchParams.get("next");
      const destination = requestedNext ? returnPath(requestedNext) : (data.user.isOwner ? "/superadmin" : data.user.roles.includes("admin") ? "/admin" : "/mi-cuenta");
      router.push(destination);
      router.refresh();
    } catch {
      setError("No se pudo conectar. Inténtalo de nuevo en unos momentos.");
      console.error("Error connecting to backend server.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="grid grid-cols-1 min-h-screen bg-[#fbf6f1] lg:grid-cols-[48%_52%]">
      <div className="flex min-h-screen flex-col px-6 py-7 sm:px-12 lg:px-[clamp(3rem,7vw,7.5rem)] lg:py-10">
        <Link href="/" className="inline-flex w-fit items-center" aria-label="Contemporáneo, volver al inicio">
          <BrandLogo showTagline />
        </Link>

        <div className="mx-auto flex w-full max-w-[500px] flex-1 flex-col justify-center ">
          <p className="text-sm font-bold uppercase tracking-[0.28em] text-[#914022]">
            {isRegister ? "Comienza tu recorrido" : "Bienvenido de nuevo"}
          </p>
          <h1 className="mt-5 font-serif text-4xl font-bold leading-tight sm:text-6xl">
            {isRegister ? "Crea tu cuenta" : "Inicia sesión"}
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-[#5f514c]">
            {isRegister
              ? "Crea tu perfil para guardar obras, comentar y construir tu propia biblioteca musical."
              : "Accede a tu cuenta para continuar disfrutando de la música clásica."}
          </p>

          <div className="my-8 flex max-w-[235px] items-center text-[#a75534]">
            <span className="h-px flex-1 bg-[#dfcabb]" />
            <span className="mx-2 text-xs">&#10022;</span>
            <span className="h-px flex-1 bg-[#dfcabb]" />
          </div>

          <div className="mb-7 grid grid-cols-2 rounded-lg border border-[#eadbd0] bg-[#f4ebe4] p-1">
            <Link href={"/login"+suffix} className={`rounded-md px-4 py-2.5 text-center text-sm font-semibold transition ${!isRegister ? "bg-white text-[#8d3f21] shadow-sm" : "text-[#6f625b]"}`}>
              Iniciar sesión
            </Link>
            <Link href={"/registro"+suffix} className={`rounded-md px-4 py-2.5 text-center text-sm font-semibold transition ${isRegister ? "bg-white text-[#8d3f21] shadow-sm" : "text-[#6f625b]"}`}>
              Registro
            </Link>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            {isRegister ? (
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Nombre artístico
                  <span className="relative mt-2 block">
                    <PersonOutlineOutlinedIcon className="absolute left-4 top-1/2 z-10 -translate-y-1/2 text-[#9b4829]" fontSize="small" />
                    <input className={fieldClass} name="displayName" placeholder="Tu nombre" autoComplete="name" required />
                  </span>
                </label>
                <label className="block text-sm font-semibold">
                  Usuario público
                  <span className="relative mt-2 block">
                    <AlternateEmailOutlinedIcon className="absolute left-4 top-1/2 z-10 -translate-y-1/2 text-[#9b4829]" fontSize="small" />
                    <input className={fieldClass} name="username" placeholder="usuario" autoComplete="username" required />
                  </span>
                </label>
                <label className="block text-sm font-semibold sm:col-span-2">
                  ¿Cómo te describes con la música?
                  <select
                    name="experienceLevel"
                    defaultValue="beginner"
                    className="mt-2 h-14 w-full rounded-lg border border-[#dfcabb] bg-white/55 px-4 text-[15px] text-[#271d19] outline-none transition focus:border-[#9b4829] focus:bg-white focus:ring-2 focus:ring-[#9b4829]/10"
                  >
                    <option value="beginner">Aficionado</option>
                    <option value="student">Estudiante</option>
                    <option value="professional">Intérprete o docente</option>
                  </select>
                </label>
              </div>
            ) : null}

            <label className="block text-sm font-semibold">
              Correo electrónico
              <span className="relative mt-2 block">
                <EmailOutlinedIcon className="absolute left-4 top-1/2 z-10 -translate-y-1/2 text-[#9b4829]" fontSize="small" />
                <input className={fieldClass} name="email" placeholder="tu@email.com" type="email" autoComplete="email" required />
              </span>
            </label>

            <label className="block text-sm font-semibold">
              Contraseña
              <span className="relative mt-2 block">
                <LockOutlinedIcon className="absolute left-4 top-1/2 z-10 -translate-y-1/2 text-[#9b4829]" fontSize="small" />
                <input className={fieldClass} name="password" placeholder="Mínimo 8 caracteres" type={showPassword ? "text" : "password"} minLength={8} autoComplete={isRegister ? "new-password" : "current-password"} required />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#675b55]" aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}>
                  {showPassword ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
                </button>
              </span>
            </label>

            <div className="flex items-center justify-between gap-4 text-sm text-[#62554e]">
              <label className="flex items-center gap-3">
                <input name="remember" type="checkbox" required={isRegister} className="h-5 w-5 rounded border-[#c99a82] accent-[#8d3f21]" />
                {isRegister ? "Acepto los términos editoriales" : "Mantener sesión en este navegador"}
              </label>
              {!isRegister && options.mail && <Link href="/acceso" className="font-medium text-[#8d3f21] underline underline-offset-4">¿Olvidaste tu contraseña?</Link>}
            </div>

            {searchParams.get("password")==="changed" && <p role="status" className="rounded-lg bg-[#edf5f1] p-3 text-sm text-[#315f56]">Contraseña actualizada. Vuelve a iniciar sesión.</p>}
            {googleNote && <p className="rounded-xl bg-[#f3e4d8] p-4 text-sm" role="status">{googleNote}</p>}
            {error ? <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

            <button className="h-14 w-full rounded-lg bg-[#8d3f21] px-5 text-base font-bold text-white shadow-lg shadow-[#8d3f21]/15 transition hover:bg-[#733217] disabled:cursor-not-allowed disabled:opacity-60" disabled={isSubmitting}>
              {isSubmitting ? "Procesando..." : isRegister ? "Crear cuenta" : "Iniciar sesión"}
            </button>
          </form>

          {options.google && <a href={"/api/auth/google/start"+suffix} className="mt-5 block rounded-xl border border-[#d9c6b7] bg-white py-4 text-center font-semibold hover:border-[#8d3f21]">Continuar con Google</a>}

          <p className="mt-8 flex items-center justify-center gap-2 text-xs text-[#746861]">
            <ShieldOutlinedIcon fontSize="small" /> Acceso seguro y cifrado
          </p>
        </div>
      </div>

      <aside className="relative hidden min-h-screen overflow-hidden lg:block">
        <Image src="/violin_contemporaneo.webp" alt="Violonchelo de madera bajo una luz cálida" fill priority sizes="52vw" className="object-cover object-[63%_50%]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(32,14,8,0.05),rgba(20,8,3,0.18))]" />
        <div className="absolute bottom-9 right-9 w-[340px] rounded-lg border border-white/20 bg-[#21130d]/80 p-7 text-white shadow-2xl backdrop-blur-md">
          <div className="flex gap-5">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full border border-[#bd6947]/60 text-[#e6845f]">
              <MusicNoteOutlinedIcon />
            </span>
            <div>
              <h2 className="font-serif text-xl font-bold">La música clásica te espera.</h2>
              <p className="mt-3 text-sm leading-6 text-white/75">Explora, aprende y vive la música como nunca antes.</p>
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
