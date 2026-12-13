"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fr">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#fbf8f1] px-6 py-20 text-center text-[#143268]">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#d48b06]">
          Mastercota
        </p>
        <h1 className="mt-3 text-3xl font-extrabold">
          Service momentanément indisponible
        </h1>
        <p className="mt-3 max-w-md text-sm text-[#4f6488]">
          Une erreur inattendue s&apos;est produite. Réessayez dans quelques secondes.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-8 rounded-xl bg-[#143268] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Réessayer
        </button>
      </body>
    </html>
  );
}
