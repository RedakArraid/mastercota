"use client";

import { WifiOff, RefreshCw } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-[80dvh] max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      <Logo href="/" size="md" className="mb-10" />
      <span className="mb-5 grid size-14 place-items-center rounded-2xl bg-secondary text-ink">
        <WifiOff className="size-6" />
      </span>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
        Vous êtes hors ligne
      </h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
        Mastercota a besoin d’une connexion internet pour vérifier les paiements
        et mettre à jour vos cotisations.
      </p>
      <Button
        size="lg"
        className="mt-8"
        onClick={() => window.location.reload()}
      >
        <RefreshCw className="size-4" />
        Réessayer
      </Button>
    </div>
  );
}
