import type { Metadata } from "next";
import { Playfair_Display } from "next/font/google";
import WorkEditorialPage from "@/features/catalog/components/WorkEditorialPage";
import { formatComposer, formatInstrument } from "@/features/catalog/catalogHelpers";
import { backendRequest } from "@/lib/api/backend";
import styles from "@/features/catalog/components/catalog.module.css";

const editorial = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-editorial",
});

type MetadataWorkPayload = {
  work?: {
    title?: string;
    composer?: string;
    instrument?: string;
    summary?: string;
  };
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const { data, status } = await backendRequest<MetadataWorkPayload>(
      `/api/catalog/works/${encodeURIComponent(slug)}`,
    );
    if (status === 200 && data?.work?.title) {
      const composer = data.work.composer ? formatComposer(data.work.composer) : "";
      const inst = data.work.instrument ? formatInstrument(data.work.instrument) : "";
      return {
        title: `${data.work.title}${composer ? ` · ${composer}` : ""} | Contemporáneo`,
        description:
          data.work.summary ||
          `Estudia ${data.work.title}${inst ? ` para ${inst}` : ""} con partitura interactiva en Contemporáneo.`,
      };
    }
  } catch {
    // Fallback editorial seguro si la obra no está disponible en build/runtime
  }
  return {
    title: "Ficha de obra | Contemporáneo",
    description: "Partituras interactivas y estudio guiado en Contemporáneo.",
  };
}

export default async function WorkPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <main className={`${styles.catalogPage} ${editorial.variable}`}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <WorkEditorialPage slug={slug} />
      </div>
    </main>
  );
}
