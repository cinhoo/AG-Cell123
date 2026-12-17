"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="empty-state">
      <h1>Não foi possível carregar esta página.</h1>
      <p>Tente novamente em instantes.</p>
      <button className="gold-button" onClick={reset}>
        Tentar novamente
      </button>
      <Link href="/" prefetch={false} className="text-button">
        Ir para o início
      </Link>
    </main>
  );
}
