import Link from "next/link";

export default function StatusPage({ code, title, message, retry }: { code: string; title: string; message: string; retry?: () => void }) {
  return <main className="flex min-h-screen items-center justify-center px-6 pb-16 pt-32 text-[#30211c]">
    <div className="w-full max-w-xl text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-[#e6d2c4] bg-[#fffaf6] font-serif text-4xl text-[#944927] shadow-sm">C</div>
      <p className="mt-8 text-[11px] font-bold uppercase tracking-[0.24em] text-[#a76d52]">Contemporáneo · {code}</p>
      <h1 className="mt-4 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">{title}</h1>
      <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-[#77645b]">{message}</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {retry && <button type="button" onClick={retry} className="rounded-xl bg-[#8d3f21] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#713019] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8d3f21]">Intentar de nuevo</button>}
        <Link href="/" className={`${retry ? "border border-[#e5d4c9] bg-white/70 text-[#694a3b] hover:bg-white" : "bg-[#8d3f21] text-white hover:bg-[#713019]"} rounded-xl px-6 py-3 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8d3f21]`}>Volver al inicio</Link>
        <Link href="/biblioteca" className="rounded-xl px-5 py-3 text-sm font-semibold text-[#8d3f21] hover:bg-white/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8d3f21]">Explorar biblioteca →</Link>
      </div>
    </div>
  </main>;
}
