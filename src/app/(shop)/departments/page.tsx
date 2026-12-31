import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { EditCard } from "@/components/edit-card";
import { byDepartment, departments, edits } from "@/lib/catalogue";
import { liveProducts } from "@/lib/db";

export const metadata: Metadata = { title: "Departments" };

export default async function DepartmentsPage() {
  const products = await liveProducts();
  return (
    <div className="wrap pt-10">
      <h1 className="text-center text-4xl font-extrabold tracking-[-0.04em] md:text-5xl">Departments</h1>
      <div className="mt-8 grid gap-3 md:grid-cols-3">
        {edits.map((e) => <EditCard key={e.title} edit={e} className="h-56" />)}
      </div>
      <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {departments.map((d) => (
          <li key={d.slug}>
            <Link href={`/departments/${d.slug}`} className="block rounded-[28px] p-4 text-white transition-transform hover:-translate-y-1" style={{ backgroundColor: d.color }}>
              <h2 className="text-xl font-bold tracking-tight">{d.name}</h2>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {byDepartment(products, d.slug).slice(0, 4).map((p) => (
                  <span key={p.slug} className="relative aspect-square overflow-hidden rounded-2xl bg-white">
                    <Image src={p.images[0]} alt="" fill sizes="120px" className="object-contain p-2" />
                  </span>
                ))}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}