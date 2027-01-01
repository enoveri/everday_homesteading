import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Settings } from "@/components/studio/settings";
import { PageHead } from "@/components/studio/ui";
import { readSettings, sql } from "@/lib/db";
import { SESSION_COOKIE, validSession } from "@/lib/studio/session";

export const metadata: Metadata = { title: "Settings" };

export default async function Page() {
  await connection();
  if (!validSession((await cookies()).get(SESSION_COOKIE)?.value)) redirect("/sign-in");
  if (!sql) return <><PageHead title="Settings" /><p className="text-muted">Connect the database to change payment numbers, contact details and delivery fees.</p></>;
  const { version, settings } = await readSettings(sql);
  return <Settings version={version} saved={settings} />;
}
