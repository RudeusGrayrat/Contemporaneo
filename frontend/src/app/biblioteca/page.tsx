import Link from "next/link";
import PublicCatalog from "@/features/catalog/components/PublicCatalog";

export default function LibraryPage() {
  return (
    <main className="min-h-screen bg-[#fff9f4] pb-20 pt-28 text-[#201816]">
      <section className="mx-auto max-w-7xl px-6 lg:px-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl font-bold tracking-tight sm:text-5xl">Biblioteca</h1>
            <p className="mt-3 text-[#5f514c]">Busca una obra y elige cómo practicarla.</p>
          </div>
          <div className="flex gap-5 text-sm font-semibold text-[#8d3f21]">
            <Link className="hover:underline" href="/pricing">
              Ver planes
            </Link>
            <Link className="hover:underline" href="/laboratorio-partituras">
              Subir una obra ↗
            </Link>
          </div>
        </header>

        <PublicCatalog />
      </section>
    </main>
  );
}
