import Link from "next/link";
import { departments } from "@/lib/catalogue";
import { DepartmentBadge } from "./department-badge";

export function DepartmentBar() {
  return (
    <nav aria-label="Departments" className="rail gap-6 py-3">
      {departments.map((d) => (
        <Link key={d.slug} href={`/departments/${d.slug}`} className="flex items-center gap-2 rounded-full font-semibold hover:text-brand">
          <DepartmentBadge department={d} />
          {d.name}
        </Link>
      ))}
    </nav>
  );
}