import { Suspense } from "react";
import AuthForm from "@/features/auth/components/AuthForm";

export default function LoginPage() {
  return (
    <main className="max-h-screen bg-[#f7eee7] text-[#201816]">
        <AuthForm mode="login" />
    </main>
  );
}
