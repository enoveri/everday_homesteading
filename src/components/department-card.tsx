import Image from "next/image";
import Link from "next/link";
import { byDepartment, departmentPictures } from "@/lib/catalogue";
import { money } from "@/lib/format";
import type { Department, Product } from "@/lib/types";
import { Cutouts } from "./cutouts";

/** Tall colour card: cut-outs, name, and two products to jump straight to. */
export function DepartmentCard({ department, products }: { department: Department; products: Product[] }) {
  // Prefer products not already shown in the illustration above.
  const shown = (slug: string) => Number(department.picks.includes(slug));
  const picks = byDepartment(products, department.slug)
    .sort((a, b) => shown(a.slug) - shown(b.slug))
    .slice(0, 2);
  return (
    <article className="relative h-[480px] w-[min(82vw,330px)] overflow-hidden rounded-[28px] text-white" style={{ backgroundColor: department.color }}>
      <Link href={`/departments/${department.slug}`} className="absolute inset-0 pt-[218px] text-center">
        <span className="absolute inset-x-0 top-0 h-[270px]">
          <Cutouts images={departmentPictures(department)} layout="tile" />
        </span>
        <h3 className="relative px-4 text-[34px] font-extrabold leading-none tracking-[-0.04em]">{department.name}</h3>
        <p className="relative mt-2 px-4 font-medium">{department.blurb}</p>
      </Link>
      <div className="absolute inset-x-3 bottom-3 grid grid-cols-2 gap-2">
        {picks.map((p) => (
          <Link key={p.slug} href={`/products/${p.slug}`} className="relative aspect-square overflow-hidden rounded-[18px] bg-white">
            <Image src={p.images[0]} alt={p.name} fill sizes="150px" className="object-contain p-3 pt-8" />
            <span className="absolute left-2 top-2 rounded-full bg-ink px-2 py-0.5 text-[13px] font-bold">{money(p.price)}</span>
          </Link>
        ))}
      </div>
    </article>
  );
}