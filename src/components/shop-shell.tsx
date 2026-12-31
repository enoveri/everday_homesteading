import { BottomNav } from "./bottom-nav";
import { Footer } from "./footer";
import { Header } from "./header";

export function ShopShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col pb-20 md:pb-0">
      <Header />
      <main id="main" className="flex-1">{children}</main>
      <Footer />
      <BottomNav />
    </div>
  );
}