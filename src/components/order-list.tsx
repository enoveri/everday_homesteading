import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { money } from "@/lib/format";
import { orderNumber, type MyOrder } from "@/lib/orders";
import { longDate } from "@/lib/studio/dates";

/** Orders kept on a device have no date or status: only the order page knows those. */
export function OrderList({ orders }: { orders: (Pick<MyOrder, "id" | "token" | "total"> & Partial<MyOrder>)[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {orders.map((o) => (
        <li key={o.token}>
          <Link href={`/orders/${o.token}`} className="flex items-center justify-between gap-4 py-5 hover:text-brand">
            <span>
              <span className="text-lg font-bold">{orderNumber(o.id)}</span>
              {o.date && <span className="block text-sm text-muted">{longDate(o.date)}, {o.status?.toLowerCase()}</span>}
            </span>
            <span className="flex items-center gap-3 font-semibold">{money(o.total)} <ChevronRight className="size-5" aria-hidden="true" /></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
