"use server";

import { FAILED, allow, type Result } from "./guard";
import { sendPush } from "./notify";

// The server sends to this address, so only real browser push services are accepted.
const HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/;

function pushAddress(endpoint: unknown) {
  if (typeof endpoint !== "string" || endpoint.length > 1000) return null;
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && !url.port && !url.username && HOSTS.test(url.hostname) ? endpoint : null;
  } catch {
    return null;
  }
}
const KEY = /^[A-Za-z0-9_-]{16,200}$/;

/** Turns on alerts for this browser and sends one straight away, so it's clear they work. */
export async function savePush(endpointInput: string, p256dh: string, auth: string): Promise<Result> {
  const access = await allow("orders");
  if (access.error !== undefined) return access;
  const endpoint = pushAddress(endpointInput);
  if (!endpoint || !KEY.test(String(p256dh)) || !KEY.test(String(auth))) return { error: "This browser's notifications aren't supported. Try Chrome, Edge, Firefox or Safari." };
  const { db, user } = access;
  try {
    await db`
      insert into push_subscriptions (endpoint, staff_id, p256dh, auth)
      values (${endpoint}, ${user.shared ? null : user.id}::uuid, ${p256dh}, ${auth})
      on conflict (endpoint) do update set staff_id = excluded.staff_id, p256dh = excluded.p256dh, auth = excluded.auth`;
  } catch (error) {
    console.error("savePush failed", error);
    return FAILED;
  }
  const sent = await sendPush([{ endpoint, p256dh, auth }], { title: "Notifications are on", body: "You'll hear about new orders here.", url: "/studio/orders", tag: "test" });
  return sent ? {} : { error: "Notifications are saved, but the test one didn't send. Try again in a moment." };
}

export async function removePush(endpoint: string): Promise<Result> {
  const access = await allow();
  if (access.error !== undefined) return access;
  if (typeof endpoint !== "string") return FAILED;
  try {
    await access.db`delete from push_subscriptions where endpoint = ${endpoint}`;
  } catch (error) {
    console.error("removePush failed", error);
    return FAILED;
  }
  return {};
}
