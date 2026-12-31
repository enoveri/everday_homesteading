import type { Metadata } from "next";
import { Cutouts } from "@/components/cutouts";
import { DepartmentBar } from "@/components/department-bar";
import { ProductGrid } from "@/components/product-grid";
import { offerPictures, offers } from "@/lib/catalogue";
import { percentOff } from "@/lib/format";

export const metadata: Metadata = { title: "Offers" };

export default function OffersPage() {
  const best = Math.max(...offers.map((p) => percentOff(p.price, p.was ?? p.price)));
  return (
    <>
      <DepartmentBar />
      <div className="wrap">
        <header className="relative overflow-hidden rounded-[32px] bg-sun px-6 py-14 text-offer md:px-12 md:py-20">
          <div className="absolute inset-y-0 right-0 hidden w-1/2 md:block">
            <Cutouts images={offerPictures} layout="wide" eager />
          </div>
          <h1 className="relative text-5xl font-extrabold tracking-[-0.05em] lg:text-8xl">Up to {best}% off</h1>
          <p className="relative mt-3 max-w-xs text-lg font-medium">{offers.length} products marked down across the shop this week.</p>
        </header>
        <div className="mt-8"><ProductGrid products={offers} /></div>
      </div>
    </>
  );
}