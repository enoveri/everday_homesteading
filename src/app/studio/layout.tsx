import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PreviewNote, StudioNav } from "@/components/studio/nav";
import { readInventory, sql } from "@/lib/db";
import { LiveInventory } from "@/lib/studio/live";
import { SESSION_COOKIE, validSession } from "@/lib/studio/session";

export const metadata: Metadata = {
  title: { default: "Studio", template: "%s | Studio" },
  robots: { index: false, follow: false },
};

/**
 * src/proxy.ts sends signed-out visitors to /sign-in, and the session is
 * checked again below before any record is read. It is one shared test
 * account: add per-person accounts and role checks before real records.
 */
export default function StudioLayout({ children }: LayoutProps<"/studio">) {
  return (
    <Suspense fallback={<p role="status" className="grid min-h-dvh place-items-center text-muted">Opening the studio</p>}>
      <WithInventory>
        <div className="min-h-dvh lg:pl-64">
          <StudioNav />
          <main id="main" className="mx-auto max-w-[1400px] px-4 py-6 md:px-8">
            <PreviewNote />
            {children}
          </main>
        </div>
      </WithInventory>
    </Suspense>
  );
}

async function WithInventory({ children }: { children: React.ReactNode }) {
  if (!sql) return <LiveInventory value={null}>{children}</LiveInventory>;
  await connection(); // The session check reads the clock, so it needs a real request.
  if (!validSession((await cookies()).get(SESSION_COOKIE)?.value)) redirect("/sign-in");
  return <LiveInventory value={await readInventory(sql)}>{children}</LiveInventory>;
}
