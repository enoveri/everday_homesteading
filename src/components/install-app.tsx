"use client";

import { Download, Share } from "lucide-react";
import { useEffect } from "react";
import { install, useInstall } from "@/lib/install";

/** Invites shoppers to install the shop. Hidden where it can't be installed or already is. */
export function InstallApp() {
  const how = useInstall();
  useEffect(() => {
    // Only adds the "You're offline" page, so the shop works without it.
    navigator.serviceWorker?.register("/shop-sw.js").catch(() => {});
  }, []);
  if (!how) return null;
  return (
    <section aria-labelledby="install-title" className="wrap">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-3xl bg-brand-deep p-6 text-white md:p-8">
        <div className="min-w-0 flex-1 basis-64">
          <h2 id="install-title" className="text-2xl font-bold tracking-tight">Get the app</h2>
          {how === "iphone" ? (
            <p className="mt-1 text-white/85">
              Tap <Share className="inline size-5 align-text-bottom" aria-hidden="true" /> Share in your browser, then choose &ldquo;Add to Home Screen&rdquo;.
            </p>
          ) : (
            <p className="mt-1 text-white/85">Open the shop straight from your home screen or desktop, like any other app.</p>
          )}
        </div>
        {how === "button" && (
          <button type="button" onClick={install} className="inline-flex h-12 items-center gap-2 rounded-full bg-sun px-6 font-bold text-ink hover:bg-white">
            <Download className="size-5" aria-hidden="true" />
            Install
          </button>
        )}
      </div>
    </section>
  );
}