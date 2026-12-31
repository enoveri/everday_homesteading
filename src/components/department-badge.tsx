import { departmentPictures } from "@/lib/catalogue";
import type { Department } from "@/lib/types";
import { Cutouts } from "./cutouts";

/** Round department icon: its lead product on a tint of its colour. */
export function DepartmentBadge({ department }: { department: Department }) {
  return (
    <span className="relative size-10 flex-none overflow-hidden rounded-full" style={{ backgroundColor: `color-mix(in srgb, ${department.color} 22%, white)` }}>
      <Cutouts images={departmentPictures(department).slice(0, 1)} layout="badge" />
    </span>
  );
}