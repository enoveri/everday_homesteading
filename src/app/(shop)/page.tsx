import Link from "next/link";
import { DepartmentBar } from "@/components/department-bar";
import { DepartmentCard } from "@/components/department-card";
import { DepartmentPicker } from "@/components/department-picker";
import { EditCard } from "@/components/edit-card";
import { Hero } from "@/components/hero";
import { InstallApp } from "@/components/install-app";
import { ProductCard } from "@/components/product-card";
import { Shelf } from "@/components/shelf";
import { byDepartment, departments, edits, essentials, heroSlides } from "@/lib/catalogue";
import { liveProducts } from "@/lib/db";

const card = "w-[44vw] max-w-[210px]";

export default async function Home() {
  const products = await liveProducts();
  const offers = products.filter((p) => p.was);
  return (
    <>
      <h1 className="sr-only">Everyday Homesteading</h1>
      <DepartmentBar />
      <Hero slides={heroSlides} />
      <div className="mt-12 space-y-16">
        {offers.length > 0 && (
          <Shelf title="This week's offers" href="/offers">
            {offers.map((p) => <ProductCard key={p.slug} product={p} className={card} />)}
          </Shelf>
        )}
        <Shelf title="Walk the aisles" href="/departments">
          {departments.map((d) => <DepartmentCard key={d.slug} department={d} products={products} />)}
        </Shelf>
        <InstallApp />
        <DepartmentPicker
          items={departments.map((d) => ({
            slug: d.slug,
            name: d.name,
            panel: (
              <>
                <div className="rail gap-3 pb-2">
                  {byDepartment(products, d.slug).map((p) => <ProductCard key={p.slug} product={p} className={card} />)}
                </div>
                <div className="mt-6 text-center">
                  <Link href={`/departments/${d.slug}`} className="inline-flex h-12 items-center rounded-full bg-ink px-6 font-bold text-white hover:bg-brand">Shop all {d.name.toLowerCase()}</Link>
                </div>
              </>
            ),
          }))}
        />
        <section className="wrap">
          <h2 className="mb-4 text-2xl font-bold tracking-tight">In the spotlight</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {edits.map((e) => <EditCard key={e.title} edit={e} className="h-[380px]" />)}
          </div>
        </section>
        <Shelf title="Everyday essentials" href="/departments/home">
          {products.filter((p) => essentials.includes(p.slug)).map((p) => <ProductCard key={p.slug} product={p} className={card} />)}
        </Shelf>
      </div>
    </>
  );
}