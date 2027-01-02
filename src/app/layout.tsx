import type { Metadata, Viewport } from "next";
import { Baloo_2, Hanken_Grotesk } from "next/font/google";
import { catchInstall } from "@/lib/install-script";
import "./globals.css";

const hanken = Hanken_Grotesk({ variable: "--font-hanken", subsets: ["latin"] });
// Rounded capitals close to the lettering on the badge; used for the wordmark only.
const baloo = Baloo_2({ variable: "--font-baloo", subsets: ["latin"], weight: "800" });

export const metadata: Metadata = {
  title: { default: "Everyday Homesteading: the store for everyday living", template: "%s | Everyday Homesteading" },
  manifest: "/shop.webmanifest",
  description:
    "Homeware, kitchen, beauty, fashion, electronics and more in one basket at Everyday Homesteading.",
};

export const viewport: Viewport = { themeColor: "#fff8ed" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Browser extensions add attributes to html and body before hydration.
    <html lang="en" suppressHydrationWarning className={`${hanken.variable} ${baloo.variable} antialiased`}>
      <body suppressHydrationWarning className="overflow-x-clip">
        <a href="#main" className="sr-only z-50 rounded-full bg-ink px-5 py-3 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
          Skip to content
        </a>
        <script dangerouslySetInnerHTML={{ __html: catchInstall }} />
        {children}
      </body>
    </html>
  );
}