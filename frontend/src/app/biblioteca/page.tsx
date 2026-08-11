import Link from "next/link";

const sections = ["Partituras", "Tablaturas", "Letra + acordes", "MIDI", "Backing tracks"];

export default function LibraryPage() {
  return (
    <main className="min-h-screen bg-[#fff9f4] px-6 pb-16 pt-32 text-[#201816]">
      <section className="mx-auto max-w-7xl">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#8d3f21]">Biblioteca</p>
        <h1 className="mt-3 font-serif text-5xl font-bold">Catalogo musical</h1>
        <p className="mt-4 max-w-2xl text-[#5f514c]">
          Aqui viviran obras gratuitas, premium y de compra individual con filtros por instrumento, nivel y formato.
        </p>

        <Link
          href="/obra/contemporaneo-demo"
          className="mt-10 block rounded-2xl border border-[#c89278] bg-white/90 p-6 shadow-xl shadow-[#8d3f21]/10 transition hover:-translate-y-1 hover:shadow-2xl"
        >
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <span className="rounded-full bg-[#f7ece4] px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#8d3f21]">
                Demo de permisos
              </span>
              <h2 className="mt-4 font-serif text-3xl font-bold">Estudio Contemporaneo Demo</h2>
              <p className="mt-3 max-w-2xl leading-7 text-[#5f514c]">
                Abre esta obra como invitado, usuario comun y admin para probar que reproducir, descargar y editar se bloquean segun permisos.
              </p>
            </div>
            <span className="inline-flex rounded-xl bg-[#8d3f21] px-5 py-4 text-sm font-bold text-white">
              Abrir visor
            </span>
          </div>
        </Link>

        <div className="mt-10 grid gap-4 md:grid-cols-5">
          {sections.map((section) => (
            <article key={section} className="rounded-2xl border border-[#ead8ca] bg-white/80 p-5 shadow-sm">
              <h2 className="font-serif text-xl font-bold">{section}</h2>
              <p className="mt-2 text-sm text-[#5f514c]">Modulo pendiente</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
