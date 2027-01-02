import type { Metadata } from "next";
import { Suspense } from "react";
import { PreviewNote, StudioNav } from "@/components/studio/nav";
import { readInventory, sql } from "@/lib/db";
import { requirePage } from "@/lib/studio/guard";
import { LiveInventory } from "@/lib/studio/live";

export const metadata: Metadata = {
  title: { default: "Studio", template: "%s | Studio" },
  robots: { index: false, follow: false },
  // Lets iPhones add the studio to the Home Screen, which they need for notifications.
  manifest: "/studio.webmanifest",
};

/**
 * src/proxy.ts turns away visitors without a genuine session. The person and
 * their access are checked here and again in every page and action.
 */
export default function StudioLayout({ children }: LayoutProps<"/studio">) {
  return (
    <Suspense fallback={<p role="status" className="grid min-h-dvh place-items-center text-muted">Opening the studio</p>}>
      <SignedIn>{children}</SignedIn>
    </Suspense>
  );
}

async function SignedIn({ children }: { children: React.ReactNode }) {
  const user = await requirePage();
  return (
    <LiveInventory value={sql ? { ...(await readInventory(sql, user.access)), access: user.access } : null}>
      <div className="min-h-dvh lg:pl-64">
        <StudioNav user={user} />
        <main id="main" className="mx-auto max-w-[1400px] px-4 py-6 md:px-8">
          <PreviewNote />
          {children}
        </main>
      </div>
    </LiveInventory>
  );
}
