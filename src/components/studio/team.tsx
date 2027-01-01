"use client";

import { Check, UserPlus } from "lucide-react";
import { useState, useTransition } from "react";
import { shortDate } from "@/lib/studio/dates";
import { ACCESS, can, type Permission } from "@/lib/studio/access";
import { addStaff, changeStaff, renewInvite } from "@/lib/studio/staff-actions";
import { ROLES, type Role, type Staff } from "@/lib/studio/types";
import { Field, Nothing, Panel, Pill, Sheet, button, input, td, th } from "./ui";

const LOST = { error: "That didn't save. Check your connection and try again." };
type Invite = { name: string; link: string; emailed: boolean };

export function Team({ staff, shared }: { staff: Staff[]; shared: boolean }) {
  const [adding, setAdding] = useState(false);
  const [invite, setInvite] = useState<Invite | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const owners = staff.filter((s) => s.role === "Owner" && s.status === "Active").length;
  // The shop must always keep one owner who can sign in. The server checks this too.
  const lastOwner = (s: Staff) => s.role === "Owner" && s.status === "Active" && owners === 1;
  const change = (id: string, what: Parameters<typeof changeStaff>[1]) =>
    start(async () => {
      const result = await changeStaff(id, what).catch(() => LOST);
      setError(result.error ?? "");
      setRemoving(null);
    });
  const renew = (s: Staff) =>
    start(async () => {
      const result = await renewInvite(s.id).catch(() => LOST);
      setError(result.error ?? "");
      if (result.error === undefined) setInvite({ name: s.name, link: result.link, emailed: result.emailed });
    });

  return (
    <>
      {shared && <p className="mb-3 rounded-xl bg-soft px-4 py-3"><b>You&apos;re using the shared login.</b> Add yourself as an owner first. Once you&apos;ve chosen a password, the shared login stops working.</p>}
      <p role="alert" className={`font-semibold text-offer ${error ? "mb-3" : ""}`}>{error}</p>
      <Panel title="Team" note="People who can open the studio" flush action={<button type="button" className={button.primary} onClick={() => setAdding(true)}><UserPlus className="size-4" aria-hidden="true" /> Add person</button>}>
        {staff.length ? (
          <ul className="divide-y divide-line border-t border-line">
            {staff.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-brand font-bold text-white">{s.name.slice(0, 1).toUpperCase()}</span>
                <span className="min-w-0 flex-1 basis-40"><span className="block font-semibold">{s.name}</span><span className="block break-all text-sm text-muted">{s.email}</span><span className="block text-sm text-muted">{s.lastSignIn ? `Last signed in ${shortDate(s.lastSignIn)}` : "Hasn't signed in yet"}</span></span>
                <Pill>{s.status}</Pill>
                <label><span className="sr-only">Role for {s.name}</span>
                  <select value={s.role} disabled={busy || lastOwner(s)} onChange={(e) => change(s.id, { role: e.target.value as Role })} className={`${input} !w-40 disabled:bg-soft`}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
                </label>
                <span className="flex flex-wrap gap-2 xl:w-96 xl:justify-end">
                  {removing === s.id ? (
                    <>
                      <button type="button" disabled={busy} className={button.danger} onClick={() => change(s.id, { remove: true })}>Remove {s.name.split(" ")[0]}</button>
                      <button type="button" className={button.plain} onClick={() => setRemoving(null)}>Keep</button>
                    </>
                  ) : (
                    <>
                      {s.status !== "Suspended" && <button type="button" disabled={busy} className={button.plain} onClick={() => renew(s)}>{s.status === "Invited" ? "New invite link" : "Reset password"}</button>}
                      {!lastOwner(s) && (
                        <>
                          <button type="button" disabled={busy} className={button.plain} onClick={() => change(s.id, { suspended: s.status !== "Suspended" })}>{s.status === "Suspended" ? "Restore" : "Suspend"}</button>
                          <button type="button" disabled={busy} className={button.plain} aria-label={`Remove ${s.name}`} onClick={() => setRemoving(s.id)}>Remove</button>
                        </>
                      )}
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : <Nothing>Nobody has their own account yet.</Nothing>}
      </Panel>
      <Panel title="What each role can do" className="mt-3" flush>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px]">
            <thead className="border-y border-line"><tr><th className={th}>Access</th>{ROLES.map((r) => <th key={r} className={`${th} !text-center`}>{r}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {(Object.keys(ACCESS) as Permission[]).map((key) => (
                <tr key={key}><th scope="row" className={`${td} text-left font-medium`}>{ACCESS[key].label}</th>
                  {ROLES.map((r) => <td key={r} className={`${td} text-center`}>{can(r, key) ? <><Check className="mx-auto size-5 text-brand" strokeWidth={3} aria-hidden="true" /><span className="sr-only">Yes</span></> : <span className="text-muted">No</span>}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      {adding && <AddPerson first={shared && !staff.length} onClose={() => setAdding(false)} onAdded={(added) => { setAdding(false); setError(""); setInvite(added); }} />}
      {invite && <InviteSheet invite={invite} onClose={() => setInvite(null)} />}
    </>
  );
}

function AddPerson({ first, onClose, onAdded }: { first: boolean; onClose: () => void; onAdded: (invite: Invite) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name"));
    setBusy(true);
    const result = await addStaff(name, String(form.get("email")), form.get("role") as Role).catch(() => LOST);
    setBusy(false);
    if (result.error !== undefined) return setError(result.error);
    onAdded({ name, link: result.link, emailed: result.emailed });
  }
  return (
    <Sheet title="Add person" onClose={onClose}>
      <form className="flex flex-1 flex-col gap-5" onSubmit={submit}>
        <Field label="Name"><input name="name" required pattern=".*\S.*" title="Enter a name" maxLength={80} autoComplete="off" className={input} /></Field>
        <Field label="Email"><input name="email" type="email" required maxLength={200} autoComplete="off" className={input} /></Field>
        <Field label="Role"><select name="role" defaultValue={first ? "Owner" : "Support"} className={input}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></Field>
        <p className="text-muted">You&apos;ll get a link for them to choose their own password.</p>
        <p role="alert" className="font-semibold text-offer">{error}</p>
        <button type="submit" disabled={busy} className={`${button.primary} mt-auto`}>{busy ? "Adding" : "Add person"}</button>
      </form>
    </Sheet>
  );
}

function InviteSheet({ invite, onClose }: { invite: Invite; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <Sheet title={`Link for ${invite.name}`} onClose={onClose}>
      <p>{invite.emailed ? "We've emailed this link to them. You can also send it yourself." : "Send this link to them yourself, for example on WhatsApp."} It works once and lasts 7 days.</p>
      <label className="mt-5 block"><span className="mb-1 block font-semibold">Link to choose a password</span>
        <input readOnly value={invite.link} onFocus={(e) => e.target.select()} className={input} />
      </label>
      <p className="mt-2 text-sm text-muted">Anyone with the link can use it, so only send it to {invite.name}. You won&apos;t see it again, but you can make a new one.</p>
      <button type="button" className={`${button.primary} mt-5`} onClick={() => navigator.clipboard.writeText(invite.link).then(() => setCopied(true), () => setCopied(false))}>{copied ? "Copied" : "Copy link"}</button>
    </Sheet>
  );
}
