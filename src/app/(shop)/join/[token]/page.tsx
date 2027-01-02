import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { JoinForm } from "@/components/join-form";
import { sql } from "@/lib/db";
import { inviteHash } from "@/lib/studio/password";

// The link works like a password until it is used.
export const metadata: Metadata = { title: "Choose your password", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function JoinPage({ params }: PageProps<"/join/[token]">) {
  return (
    <div className="wrap max-w-lg py-16">
      <Suspense fallback={<p role="status" className="text-muted">Checking your link…</p>}>
        <Join params={params} />
      </Suspense>
    </div>
  );
}

async function Join({ params }: Pick<PageProps<"/join/[token]">, "params">) {
  const { token } = await params;
  const [person] = sql
    ? await sql`select name, email, role = 'CEO' and status = 'Invited' as "askName" from staff where invite_hash = ${inviteHash(token)} and invite_expires > now() and status <> 'Suspended'`
    : [];
  if (!person) {
    return (
      <>
        <h1 className="text-4xl font-extrabold tracking-[-0.04em]">This link doesn&apos;t work</h1>
        <p className="mt-3 text-lg text-muted">It has been used or is out of date. <Link href="/sign-in/link" className="font-semibold text-brand underline underline-offset-4">Get a new one</Link></p>
      </>
    );
  }
  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-[-0.04em]">{person.askName ? "Welcome" : `Hello, ${person.name.split(" ")[0]}`}</h1>
      <p className="mt-3 text-lg text-muted">Choose a password for the studio. You&apos;ll sign in with {person.email}.</p>
      <JoinForm token={token} email={person.email} askName={person.askName} />
    </>
  );
}
