import type { Metadata } from "next";
import { Settings } from "@/components/studio/settings";
import { PageHead } from "@/components/studio/ui";
import { readSettings, sql } from "@/lib/db";
import { requirePage } from "@/lib/studio/guard";

export const metadata: Metadata = { title: "Settings" };

export default async function Page() {
  await requirePage("settings");
  if (!sql) return <><PageHead title="Settings" /><p className="text-muted">Connect the database to change payment numbers, contact details and delivery fees.</p></>;
  const { version, settings } = await readSettings(sql);
  return <Settings version={version} saved={settings} />;
}
