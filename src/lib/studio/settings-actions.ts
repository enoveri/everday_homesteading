"use server";

import { updateTag } from "next/cache";
import { SETTINGS_TAG } from "@/lib/db";
import { checkSettings, type ShopSettings } from "@/lib/settings";
import { FAILED, allow } from "./guard";

type Saved = { version: number; settings: ShopSettings; error?: undefined } | { error: string };

/** Adds a new version instead of overwriting, so earlier payment numbers can always be traced. */
export async function saveSettings(version: number, input: ShopSettings): Promise<Saved> {
  const access = await allow("settings");
  if (access.error !== undefined) return access;
  const { db, user } = access;
  if (!Number.isInteger(version) || version < 0) return FAILED;
  const checked = checkSettings(input);
  if (checked.error !== undefined) return { error: checked.error };
  try {
    const rows = await db`
      insert into shop_settings (version, data, changed_by)
      select ${version + 1}::int, ${JSON.stringify(checked.settings)}::jsonb, ${user.shared ? user.name : `${user.name} <${user.email}>`}::text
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
