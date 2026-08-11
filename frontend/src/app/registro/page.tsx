import { Suspense } from "react";
import AuthForm from "@/features/auth/components/AuthForm";

export default function RegisterPage() {
  return (
    <main className="min-h-screen bg-[#f7eee7] text-[#201816]">
      <Suspense fallback={<div className="grid min-h-screen place-items-center text-[#5f514c]">Cargando registro...</div>}>
        <AuthForm mode="register" />
      </Suspense>
    </main>
  );
}
