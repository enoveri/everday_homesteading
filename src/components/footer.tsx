import Link from "next/link";
import { departments } from "@/lib/catalogue";
import { shopSettings } from "@/lib/db";
import { ContactLinks } from "./contact-links";
import { Logo } from "./logo";

export async function Footer() {
  const settings = await shopSettings();
  return (
    <footer className="mt-20 bg-brand-deep text-white">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.2fr_2fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-3 max-w-xs text-white/85">Everything for the house, in one basket.</p>
          <ContactLinks settings={settings} className="mt-4 text-white/85" link="text-white" />
        </div>
        <nav aria-label="Departments">
          <h2 className="mb-2 font-bold">Departments</h2>
          <ul className="grid grid-cols-2 gap-x-6">
            {departments.map((d) => (
              <li key={d.slug}>
                <Link href={`/departments/${d.slug}`} className="inline-block py-1.5 text-white/85 hover:text-white hover:underline">{d.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Your account">
          <h2 className="mb-2 font-bold">Your shop</h2>
          <ul>
            {[["Offers", "/offers"], ["Basket", "/basket"], ["Saved", "/saved"], ["Orders", "/orders"], ["Your account", "/account"], ["Privacy", "/privacy"]].map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="inline-block py-1.5 text-white/85 hover:text-white hover:underline">{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="wrap border-t border-white/20 py-5 text-sm text-white/85">
        Design preview: products, prices and ratings are sample data.{" "}
        <Link href="/studio" className="font-semibold text-white underline underline-offset-4">Open the studio</Link>
      </p>
    </footer>
  );
}