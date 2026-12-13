"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-lg flex-col items-center justify-center px-6 py-20 text-center">
      <Logo href="/" size="sm" className="mb-8" />
      <p className="text-sm font-semibold uppercase tracking-widest text-primary">
        Incident temporaire
      </p>
      <h1 className="mt-3 text-3xl font-extrabold text-ink">
        Une erreur est survenue
      </h1>
      <p className="mt-3 text-muted-foreground">
        Veuillez réessayer dans un instant ou revenir à l&apos;accueil.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button onClick={reset}>Réessayer</Button>
        <Button asChild variant="outline">
          <Link href="/">Accueil</Link>
        </Button>
      </div>
    </div>
  );
}
