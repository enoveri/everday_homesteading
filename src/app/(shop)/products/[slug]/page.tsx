import { ChevronDown, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/buy-box";
import { DepartmentBadge } from "@/components/department-badge";
import { ProductGallery } from "@/components/product-gallery";
import { ProductCard } from "@/components/product-card";
import { Shelf } from "@/components/shelf";
import { byDepartment, getDepartment } from "@/lib/catalogue";
import { liveProducts } from "@/lib/db";
import { count, money, percentOff } from "@/lib/format";

const getProduct = async (slug: string) => (await liveProducts()).find((p) => p.slug === slug);

export const generateStaticParams = async () => (await liveProducts()).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  return { title: product?.name, description: product?.description };
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const department = getDepartment(product.department)!;
  const related = byDepartment(await liveProducts(), product.department).filter((p) => p.slug !== product.slug);

  return (
    <>
      <div className="wrap grid gap-8 pt-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-14">
        <ProductGallery key={product.slug} images={product.images} name={product.name} />
        <div className="md:py-4">
          <Link href={`/departments/${department.slug}`} className="inline-flex items-center gap-2 font-semibold hover:text-brand">
            <DepartmentBadge department={department} />
            {department.name}
          </Link>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-[-0.03em] md:text-4xl">{product.name}</h1>
          <p className="mt-1 text-muted">{product.unit}</p>
          {product.ratings > 0 && <p className="mt-2 flex items-center gap-1.5">
            <Star className="size-4 fill-ink" aria-hidden="true" />
            <span className="font-bold">{product.rating.toFixed(1)}</span>
            <span className="text-muted">from {count(product.ratings)} ratings</span>
          </p>}
          <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl font-bold">
            <span className={product.was ? "text-offer" : ""}>{money(product.price)}</span>
            {product.was && (
              <>
                <s className="text-lg font-medium text-muted"><span className="sr-only">Was </span>{money(product.was)}</s>
                <span className="rounded-full bg-sun px-3 py-1 text-sm text-offer">{percentOff(product.price, product.was)}% off</span>
              </>
            )}
          </p>
          <BuyBox key={product.slug} product={product} />
          <details open className="group mt-8 border-t border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
              Description
              <ChevronDown className="size-5 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="max-w-prose pb-5 leading-relaxed">{product.description}</p>
          </details>
        </div>
      </div>
      <div className="mt-16">
        <Shelf title={`More from ${department.name.toLowerCase()}`} href={`/departments/${department.slug}`}>
          {related.map((p) => <ProductCard key={p.slug} product={p} className="w-[44vw] max-w-[210px]" />)}
        </Shelf>
      </div>
    </>
  );
}