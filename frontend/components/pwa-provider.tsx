"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type PwaContextValue = {
  canInstall: boolean;
  isInstalled: boolean;
  isIosSafari: boolean;
  installApp: () => Promise<void>;
};

const PwaContext = React.createContext<PwaContextValue>({
  canInstall: false,
  isInstalled: false,
  isIosSafari: false,
  installApp: async () => undefined,
});

const DISMISS_KEY = "mastercota:pwa-dismissed-until";
const DISMISS_TTL_MS = 14 * 24 * 60 * 60 * 1000;

export function usePwaInstall() {
  return React.useContext(PwaContext);
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [deferredPrompt, setDeferredPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = React.useState(false);
  const [isIosSafari, setIsIosSafari] = React.useState(false);
  const [dismissed, setDismissed] = React.useState(true);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;
    setIsInstalled(Boolean(standalone));

    const ua = window.navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    const isWebKit = /WebKit/i.test(ua);
    const isOtherIosBrowser = /CriOS|FxiOS|EdgiOS/i.test(ua);
    setIsIosSafari(Boolean(isIos && isWebKit && !isOtherIosBrowser && !standalone));

    try {
      const until = Number(localStorage.getItem(DISMISS_KEY) || "0");
      setDismissed(Date.now() < until);
    } catch {
      setDismissed(false);
    }

    const isSecureOrigin =
      window.location.protocol === "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if ("serviceWorker" in navigator && isSecureOrigin) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => undefined);
    }

    function onBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    }

    function onAppInstalled() {
      setIsInstalled(true);
      setDeferredPrompt(null);
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const installApp = React.useCallback(async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice.catch(() => null);
    if (choice?.outcome === "accepted") {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  }, [deferredPrompt]);

  const dismissBanner = React.useCallback(() => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_TTL_MS));
    } catch {
      /* ignore storage errors */
    }
  }, []);

  const canInstall = Boolean(deferredPrompt) && !isInstalled;
  const hiddenRoute =
    pathname?.startsWith("/admin") || pathname?.startsWith("/auth");
  const showBanner = canInstall && !dismissed && !hiddenRoute;

  return (
    <PwaContext.Provider
      value={{ canInstall, isInstalled, isIosSafari, installApp }}
    >
      {children}
      {showBanner ? (
        <div
          role="region"
          aria-label="Installer Mastercota"
          className="fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-border/80 bg-white/95 px-4 py-3 shadow-[0_18px_50px_-24px_rgb(20_50_104_/_55%)] backdrop-blur md:bottom-5 md:left-auto md:right-5"
        >
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink">Installer Mastercota</p>
            <p className="truncate text-xs text-muted-foreground">
              Accès rapide depuis votre écran d’accueil
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button size="sm" onClick={installApp}>
              <Download className="size-3.5" />
              Installer
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="size-8"
              aria-label="Fermer"
              onClick={dismissBanner}
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>
      ) : null}
    </PwaContext.Provider>
  );
}
