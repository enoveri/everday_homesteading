"use server";

import { refresh } from "next/cache";
import { UUID } from "@/lib/db";
import { FAILED, allow, siteOrigin, type Result } from "./guard";
import { emailReady, sendEmail } from "./notify";
import { newInvite } from "./password";
import { ROLES, type Role } from "./types";

type Invited = { link: string; emailed: boolean; error?: undefined } | { error: string };

const LAST_OWNER = { error: "The shop needs at least one active owner." };
const EMAIL = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/;

async function send(name: string, email: string, token: string): Promise<Invited> {
  const link = `${await siteOrigin()}/join/${token}`;
  const emailed =
    emailReady() &&
    (await sendEmail([email], "Your Everyday Homesteading studio sign-in", `Hello ${name},\n\nUse this link to choose your password for the Everyday Homesteading studio:\n${link}\n\nIt works once and lasts 7 days. If you weren't expecting this, ignore it.`));
  return { link, emailed };
}

export async function addStaff(nameInput: string, emailInput: string, role: Role): Promise<Invited> {
  const access = await allow("team");
  if (access.error !== undefined) return access;
  const name = typeof nameInput === "string" ? nameInput.trim().replace(/\s+/g, " ").slice(0, 80) : "";
  const email = typeof emailInput === "string" ? emailInput.trim().toLowerCase() : "";
  if (!name) return { error: "Enter a name." };
  if (email.length > 200 || !EMAIL.test(email)) return { error: "Check the email address." };
  if (!ROLES.includes(role)) return { error: "Choose a role." };
  const invite = newInvite();
  try {
    const rows = await access.db`
      insert into staff (name, email, role, invite_hash, invite_expires)
      values (${name}, ${email}, ${role}, ${invite.hash}, now() + interval '7 days')
      on conflict (email) do nothing returning id`;
    if (!rows.length) return { error: "Someone on the team already uses that email." };
  } catch (error) {
    console.error("addStaff failed", error);
    return FAILED;
  }
  const result = await send(name, email, invite.token);
  refresh();
  return result;
}

/** A fresh link for someone who lost theirs or forgot their password. Older links stop working. */
export async function renewInvite(id: string): Promise<Invited> {
  const access = await allow("team");
  if (access.error !== undefined) return access;
  if (!UUID.test(String(id))) return FAILED;
  const invite = newInvite();
  try {
    const [person] = await access.db`
      update staff set invite_hash = ${invite.hash}, invite_expires = now() + interval '7 days'
      where id = ${id}::uuid and status <> 'Suspended' returning name, email`;
    if (!person) return { error: "Restore this person before sending a link." };
    return await send(person.name, person.email, invite.token);
  } catch (error) {
    console.error("renewInvite failed", error);
    return FAILED;
  }
}

/** Changes run one at a time under a lock, so two owners can't remove each other at once. */
export async function changeStaff(id: string, change: { role: Role } | { suspended: boolean } | { remove: true }): Promise<Result> {
  const access = await allow("team");
  if (access.error !== undefined) return access;
  const { db } = access;
  if (!UUID.test(String(id)) || !change || typeof change !== "object") return FAILED;
  const lock = db`select pg_advisory_xact_lock(7201)`;
  // Anyone may change unless they are the only active owner.
  const allowed = db`(s.role <> 'Owner' or s.status <> 'Active' or exists (select 1 from staff o where o.role = 'Owner' and o.status = 'Active' and o.id <> s.id))`;
  try {
    let rows;
    if ("role" in change) {
      if (!ROLES.includes(change.role)) return FAILED;
      [, rows] = await db.transaction([lock, db`update staff s set role = ${change.role} where id = ${id}::uuid and (${change.role} = 'Owner' or ${allowed}) returning id`]);
    } else if ("suspended" in change) {
      [, rows] = await db.transaction([
        lock,
        change.suspended === true
          ? db`update staff s set status = 'Suspended', invite_hash = null, invite_expires = null where id = ${id}::uuid and ${allowed} returning id`
          : // Someone suspended before they chose a password still needs a link.
            db`update staff s set status = case when password_hash is null then 'Invited' else 'Active' end where id = ${id}::uuid and status = 'Suspended' returning id`,
      ]);
    } else if (change.remove === true) {
      [, rows] = await db.transaction([lock, db`delete from staff s where id = ${id}::uuid and ${allowed} returning id`]);
    } else return FAILED;
    if (!rows.length) return LAST_OWNER;
  } catch (error) {
    console.error("changeStaff failed", error);
    return FAILED;
  }
  refresh();
  return {};
}
