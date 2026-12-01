"use client";

import { useEffect } from "react";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaRegistrar({
  onInstallAvailable,
}: {
  onInstallAvailable: (evt: BeforeInstallPromptEvent | null) => void;
}) {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration errors in unsupported/private contexts.
      });
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      onInstallAvailable(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => onInstallAvailable(null);

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, [onInstallAvailable]);

  return null;
}
