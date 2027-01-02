"use server";

import { refresh } from "next/cache";
import { UUID } from "@/lib/db";
import { customAccess } from "./access";
import { FAILED, allow, siteOrigin, type Result } from "./guard";
import { emailReady, sendEmail } from "./notify";
import { newInvite } from "./password";
import { ROLES, type Role } from "./types";

type Invited = { link: string; emailed: boolean; error?: undefined } | { error: string };

const ONLY_CEO = { error: "The CEO's account can't be changed here." };
// Nobody becomes CEO from the studio: that account is set up by email (link-actions.ts).
const isStaffRole = (role: unknown) => role !== "CEO" && ROLES.includes(role as Role);
const EMAIL = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/;

async function send(name: string, email: string, token: string): Promise<Invited> {
  const link = `${await siteOrigin()}/join/${token}`;
  const emailed =
    emailReady() &&
    (await sendEmail([email], "Your Everyday Homesteading studio sign-in", `Hello ${name},\n\nUse this link to choose your password for the Everyday Homesteading studio:\n${link}\n\nIt works once and lasts 7 days. If you weren't expecting this, ignore it.`));
  return { link, emailed };
}

export async function addStaff(nameInput: string, emailInput: string, role: Role, chosen: string[] | null): Promise<Invited> {
  const access = await allow("team");
  if (access.error !== undefined) return access;
  const name = typeof nameInput === "string" ? nameInput.trim().replace(/\s+/g, " ").slice(0, 80) : "";
  const email = typeof emailInput === "string" ? emailInput.trim().toLowerCase() : "";
  if (!name) return { error: "Enter a name." };
  if (email.length > 200 || !EMAIL.test(email)) return { error: "Check the email address." };
  if (!isStaffRole(role)) return { error: "Choose a role." };
  const invite = newInvite();
  try {
    const rows = await access.db`
      insert into staff (name, email, role, access, invite_hash, invite_expires)
      values (${name}, ${email}, ${role}, ${customAccess(role, chosen)}::text[], ${invite.hash}, now() + interval '7 days')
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

/** Changes run one at a time under a lock, so two people can't remove each other at once. */
export async function changeStaff(id: string, change: { role: Role } | { role: Role; access: string[] | null } | { suspended: boolean } | { remove: true }): Promise<Result> {
  const access = await allow("team");
  if (access.error !== undefined) return access;
  const { db } = access;
  if (!UUID.test(String(id)) || !change || typeof change !== "object") return FAILED;
  const lock = db`select pg_advisory_xact_lock(7201)`;
  // A CEO's account only changes when another CEO has taken over.
  const allowed = db`(s.role <> 'CEO' or exists (select 1 from staff o where o.role = 'CEO' and o.status = 'Active' and o.id <> s.id))`;
  try {
    let rows;
    if ("role" in change) {
      if (!isStaffRole(change.role)) return FAILED;
      // A new role starts from its defaults unless access was chosen with it.
      const custom = "access" in change ? customAccess(change.role, change.access) : null;
      [, rows] = await db.transaction([lock, db`update staff s set role = ${change.role}, access = ${custom}::text[] where id = ${id}::uuid and ${allowed} returning id`]);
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
    if (!rows.length) return ONLY_CEO;
  } catch (error) {
    console.error("changeStaff failed", error);
    return FAILED;
  }
  refresh();
  return {};
}
