"use client";

import { useSyncExternalStore } from "react";

type InstallEvent = Event & { prompt(): Promise<unknown> };
declare global {
  interface Window {
    installEvent?: { event: InstallEvent; app: string } | null;
  }
}

const currentApp = () => (location.pathname.split("/")[1] === "studio" ? "studio" : "shop");

function watch(changed: () => void) {
  window.addEventListener("installchange", changed);
  return () => window.removeEventListener("installchange", changed);
}

/** "button" when the browser can install with one press, "iphone" when it's done from the Share menu, otherwise null. */
function how() {
  if (matchMedia("(display-mode: standalone)").matches || ("standalone" in navigator && navigator.standalone)) return null;
  if (window.installEvent?.app === currentApp()) return "button" as const;
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return apple ? ("iphone" as const) : null;
}

export const useInstall = () => useSyncExternalStore(watch, how, () => null);

export async function install() {
  const offer = window.installEvent;
  if (!offer) return;
  // A browser's offer can only be used once.
  window.installEvent = null;
  await offer.event.prompt().catch(() => {});
  window.dispatchEvent(new Event("installchange"));
}