import type { Metadata } from "next";
import { PreviewNote, StudioNav } from "@/components/studio/nav";

export const metadata: Metadata = {
  title: { default: "Studio", template: "%s | Studio" },
  robots: { index: false, follow: false },
};

/**
 * There is no sign-in yet, so anyone with the link can open these pages.
 * Before real records are connected, check the user's role here and again
 * in every server action.
 */
export default function StudioLayout({ children }: LayoutProps<"/studio">) {
  return (
    <div className="min-h-dvh lg:pl-64">
      <StudioNav />
      <main id="main" className="mx-auto max-w-[1400px] px-4 py-6 md:px-8">
        <PreviewNote />
        {children}
      </main>
    </div>
  );
}
