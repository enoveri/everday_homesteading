import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { Cutouts } from "@/components/cutouts";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/product-grid";
import { byDepartment, departmentPictures, departments, getDepartment } from "@/lib/catalogue";
import { liveProducts } from "@/lib/db";

export const generateStaticParams = () => departments.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/departments/[slug]">): Promise<Metadata> {
  const department = getDepartment((await params).slug);
  return { title: department?.name, description: department?.blurb };
}

export default async function DepartmentPage({ params }: PageProps<"/departments/[slug]">) {
  const department = getDepartment((await params).slug);
  if (!department) notFound();
  return (
    <div className="wrap pt-4">
      <header className="relative overflow-hidden rounded-[32px] text-white" style={{ backgroundColor: department.color }}>
        <div className="absolute inset-y-0 right-0 hidden w-3/5 md:block">
          <Cutouts images={departmentPictures(department)} layout="wide" eager />
        </div>
        <div className="relative px-6 py-14 md:px-12 md:py-20">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm font-semibold">
            <Link href="/departments" className="underline-offset-4 hover:underline">Departments</Link>
            <ChevronRight className="size-4" aria-hidden="true" />
            <span aria-current="page">{department.name}</span>
          </nav>
          <h1 className="mt-3 text-5xl font-extrabold tracking-[-0.05em] md:text-7xl">{department.name}</h1>
          <p className="mt-2 text-lg font-medium">{department.blurb}</p>
        </div>
      </header>
      <div className="mt-8">
        <ProductGrid key={department.slug} products={byDepartment(await liveProducts(), department.slug)} />
      </div>
    </div>
  );
}