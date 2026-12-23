import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { backendRequest } from "@/lib/api/backend";
import { sessionCookieName } from "@/lib/api/config";
import OwnerPanel from "./OwnerPanel";

export default async function Page() {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) notFound();
  const { data, status } = await backendRequest<{ user?: { isOwner: boolean } }>("/api/auth/me", {
    headers: { Authorization: "Bearer " + token },
  });
  if (status !== 200 || !data.user?.isOwner) notFound();
  return <OwnerPanel />;
}
