"use server";

import { after } from "next/server";
import { sql } from "@/lib/db";
import { siteOrigin } from "./guard";
import { emailReady, sendEmail } from "./notify";
import { newInvite } from "./password";

export type LinkState = { error?: string; sent?: boolean };

const ceoEmail = () => process.env.CEO_EMAIL?.trim().toLowerCase() || null;

/**
 * Emails a link for choosing a password: the CEO's sign-up, or a forgotten password.
 * Reading that mailbox is the proof, so knowing the address isn't enough. The answer
 * is the same for every address, so it never reveals who is on the team.
 */
export async function requestLink(_: LinkState, form: FormData): Promise<LinkState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  if (!sql || !emailReady()) return { error: "This isn't set up on this site yet." };
  const db = sql;
  const origin = await siteOrigin();
  after(async () => {
    try {
      if (email === ceoEmail()) {
        await db`
          insert into staff (name, email, role) values ('CEO', ${email}, 'CEO')
          on conflict (email) do update set role = 'CEO', access = null where staff.role <> 'CEO' and staff.status <> 'Suspended'`;
      }
      const invite = newInvite();
      // At most five a day each, a minute apart, so nobody can flood a mailbox or use up the day's emails.
      const [person] = await db`
        update staff set invite_hash = ${invite.hash}, invite_expires = now() + interval '1 day', link_sent = now(),
          links = case when link_sent > now() - interval '1 day' then links + 1 else 1 end
        where email = ${email} and status <> 'Suspended'
          and (link_sent is null or link_sent < now() - interval '1 day' or (links < 5 and link_sent < now() - interval '1 minute'))
        returning name, role, status`;
      if (!person) return;
      const hello = person.role === "CEO" && person.status === "Invited" ? "Hello," : `Hello ${person.name},`;
      await sendEmail([email], "Your Everyday Homesteading studio link", `${hello}\n\nUse this link to choose your password for the Everyday Homesteading studio:\n${origin}/join/${invite.token}\n\nIt works once and lasts 24 hours. If you didn't ask for it, ignore this email and nothing changes.`);
    } catch (error) {
      console.error("requestLink failed", (error as Error).name);
    }
  });
  return { sent: true };
}
