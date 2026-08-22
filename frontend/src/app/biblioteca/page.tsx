import PublicCatalog from "@/features/catalog/components/PublicCatalog";

export default function LibraryPage() {
  return (
    <main className="min-h-screen bg-[#fff9f4] px-6 pb-16 pt-32 text-[#201816]">
      <section className="mx-auto max-w-7xl">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#8d3f21]">Biblioteca</p>
        <h1 className="mt-3 font-serif text-5xl font-bold">Catalogo musical</h1>
        <p className="mt-4 max-w-2xl text-[#5f514c]">
          Obras publicadas, versionadas y entregadas segun el acceso de cada usuario.
        </p>
        <PublicCatalog />
      </section>
    </main>
  );
}
