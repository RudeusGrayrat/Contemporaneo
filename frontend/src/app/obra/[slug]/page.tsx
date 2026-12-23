import WorkEditorialPage from "@/features/catalog/components/WorkEditorialPage";

export default async function WorkPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <main className="min-h-screen bg-[#fff9f4] px-6 pb-20 pt-28 text-[#201816] lg:px-10">
      <div className="mx-auto max-w-7xl">
        <WorkEditorialPage slug={slug} />
      </div>
    </main>
  );
}
