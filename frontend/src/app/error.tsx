"use client";

import StatusPage from "./_components/StatusPage";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <StatusPage code="Ha ocurrido un error" title="Hagamos una pausa" message="Algo no ha salido como esperábamos. Inténtalo de nuevo o continúa explorando la plataforma." retry={reset} />;
}
