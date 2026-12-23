import { Suspense } from "react";
import MusicWorkspace from "@/features/workspace/components/MusicWorkspace";

export default async function WorkspacePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-[#f5efea] px-6 text-[#5f4d46]">
          <p className="text-sm font-semibold">Preparando estudio musical...</p>
        </main>
      }
    >
      <MusicWorkspace slug={slug} />
    </Suspense>
  );
}
