import { Cormorant_Garamond } from "next/font/google";
import AccountPanel from "@/features/profile/components/AccountPanel";

const editorialSerif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-editorial",
});

export default function AccountPage() {
  return (
    <main
      className={`${editorialSerif.variable} min-h-screen bg-[#faf6f0] px-4 pb-20 pt-28 text-[#241612] sm:px-6 lg:px-10`}
    >
      <div className="mx-auto max-w-6xl">
        <AccountPanel />
      </div>
    </main>
  );
}
