import type { Metadata } from "next";
import { Users } from "@/components/studio/users";
import { sql } from "@/lib/db";
import { can } from "@/lib/studio/access";
import { requirePage } from "@/lib/studio/guard";
import type { Staff } from "@/lib/studio/types";

export const metadata: Metadata = { title: "Users" };

export default async function Page() {
  const user = await requirePage("customers");
  const staff = sql && can(user.role, "team")
    ? ((await sql`
        select id::text, name, email, role, status, to_char(last_sign_in at time zone 'Africa/Kampala', 'YYYY-MM-DD') as "lastSignIn"
        from staff order by created_at`) as Staff[])
    : null;
  return <Users staff={staff} shared={user.shared} />;
}
