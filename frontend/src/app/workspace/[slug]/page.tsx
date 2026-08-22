import MusicWorkspace from "@/features/workspace/components/MusicWorkspace";

export default async function WorkspacePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <MusicWorkspace slug={slug} />;
}
