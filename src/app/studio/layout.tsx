import type { Metadata } from "next";
import { PreviewNote, StudioNav } from "@/components/studio/nav";

export const metadata: Metadata = {
  title: { default: "Studio", template: "%s | Studio" },
  robots: { index: false, follow: false },
};

/**
 * src/proxy.ts sends signed-out visitors to /sign-in. That is one shared test
 * account: before real records are connected, check the user's role wherever
 * data is read and in every server action.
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
