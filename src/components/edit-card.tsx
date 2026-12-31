import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Edit } from "@/lib/types";
import { Cutouts } from "./cutouts";

export function EditCard({ edit, className = "" }: { edit: Edit; className?: string }) {
  return (
    <Link href={edit.href} className={`relative block overflow-hidden rounded-[28px] text-white ${className}`} style={{ backgroundColor: edit.color }}>
      <span className="absolute inset-x-0 bottom-16 top-0"><Cutouts images={edit.images} layout="tile" /></span>
      <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 pt-14" style={{ background: `linear-gradient(to top, ${edit.color} 60%, transparent)` }}>
        <span>
          <span className="block text-3xl font-extrabold leading-tight tracking-[-0.03em]">{edit.title}</span>
          <span className="mt-0.5 block font-medium">{edit.text}</span>
        </span>
        <span className="grid size-11 flex-none place-items-center rounded-full bg-white text-ink">
          <ArrowRight className="size-5" aria-hidden="true" />
        </span>
      </span>
    </Link>
  );
}