import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Link from "next/link";
import { Playfair_Display } from "next/font/google";
import { Suspense } from "react";
import PublicCatalog from "@/features/catalog/components/PublicCatalog";
import styles from "@/features/catalog/components/catalog.module.css";

const editorial = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-editorial",
});

export default function LibraryPage() {
  return (
    <main className={`${styles.catalogPage} ${editorial.variable}`}>
      <section className="mx-auto max-w-[1220px] px-5 sm:px-8 lg:px-10">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e8dcd0] pb-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#933a20]">
              Catálogo editorial
            </p>
            <h1 className={`${styles.editorialHeading} mt-1.5 text-4xl font-bold tracking-tight text-[#241612] sm:text-5xl`}>
              Biblioteca
            </h1>
            <p className="mt-2 text-sm text-[#665348]">
              Explora ediciones verificadas, escucha un fragmento y abre el estudio interactivo.
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm font-semibold">
            <Link className="text-[#7c3d22] transition hover:underline" href="/pricing">
              Ver planes
            </Link>
            <Link
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#cfb4a0] bg-[#fffdf9] px-4 text-[#2c1b15] transition hover:border-[#933a20] hover:text-[#933a20]"
              href="/studio"
            >
              <AddRoundedIcon sx={{ fontSize: 17 }} />
              Subir obra
            </Link>
          </div>
        </header>

        <Suspense
          fallback={
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="aspect-[4/5] animate-pulse rounded-xl border border-[#e6d8ca] bg-[#fffdf9]"
                />
              ))}
            </div>
          }
        >
          <PublicCatalog />
        </Suspense>
      </section>
    </main>
  );
}
