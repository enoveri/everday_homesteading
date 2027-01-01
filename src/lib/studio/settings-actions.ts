"use server";

import { updateTag } from "next/cache";
import { SETTINGS_TAG } from "@/lib/db";
import { checkSettings, type ShopSettings } from "@/lib/settings";
import { FAILED, SIGNED_OUT, studioDatabase } from "./guard";

type Saved = { version: number; settings: ShopSettings; error?: undefined } | { error: string };

/** Adds a new version instead of overwriting, so earlier payment numbers can always be traced. */
export async function saveSettings(version: number, input: ShopSettings): Promise<Saved> {
  const db = await studioDatabase();
  if (!db) return SIGNED_OUT;
  if (!Number.isInteger(version) || version < 0) return FAILED;
  const checked = checkSettings(input);
  if (checked.error !== undefined) return { error: checked.error };
  try {
    const rows = await db`
      insert into shop_settings (version, data)
      select ${version + 1}::int, ${JSON.stringify(checked.settings)}::jsonb
      where ${version}::int = (select coalesce(max(version), 0) from shop_settings)
      on conflict (version) do nothing
      returning version`;
    if (!rows.length) return { error: "Someone else changed the settings. Reload the page to see them, then make your change again." };
  } catch (error) {
    console.error("saveSettings failed", error);
    return FAILED;
  }
  updateTag(SETTINGS_TAG);
  return { version: version + 1, settings: checked.settings };
}
