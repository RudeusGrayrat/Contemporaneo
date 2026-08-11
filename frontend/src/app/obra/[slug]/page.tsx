import TablatureViewer from "@/features/content/components/TablatureViewer";

export default function WorkPage({ params }: { params: { slug: string } }) {
  return (
    <main className="min-h-screen bg-[#fff9f4] px-6 pb-16 pt-32 text-[#201816]">
      <div className="mx-auto max-w-7xl">
        <TablatureViewer slug={params.slug} />
      </div>
    </main>
  );
}