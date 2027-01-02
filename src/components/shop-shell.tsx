import { Suspense } from "react";
import { googleClientId } from "@/lib/customer";
import { BottomNav } from "./bottom-nav";
import { Footer } from "./footer";
import { OneTap } from "./google-sign-in";
import { Header } from "./header";

export function ShopShell({ children }: { children: React.ReactNode }) {
  const clientId = googleClientId();
  return (
    <div className="flex min-h-dvh flex-col pb-20 md:pb-0">
      <Header />
      <main id="main" className="flex-1">{children}</main>
      <Footer />
      <BottomNav />
      {clientId && <Suspense><OneTap clientId={clientId} /></Suspense>}
    </div>
  );
}