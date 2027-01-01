import type { Metadata } from "next";
import { Account } from "@/components/studio/account";
import { sql } from "@/lib/db";
import { requirePage } from "@/lib/studio/guard";
import { emailReady, pushKey } from "@/lib/studio/notify";

export const metadata: Metadata = { title: "My account" };

export default async function Page() {
  const user = await requirePage();
  const devices = sql ? await sql`select endpoint from push_subscriptions where staff_id is not distinct from ${user.shared ? null : user.id}::uuid` : [];
  return <Account user={user} pushKey={sql ? pushKey() : null} emailReady={emailReady()} devices={devices.map((d) => d.endpoint)} />;
}
