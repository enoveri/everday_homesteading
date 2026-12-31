"use client";

import { useState } from "react";

export function SignInForm() {
  const [notice, setNotice] = useState(false);
  return (
    <form className="mt-8" onSubmit={(e) => { e.preventDefault(); setNotice(true); }}>
      <label htmlFor="email" className="mb-2 block font-bold">Email</label>
      <input id="email" name="email" type="email" required autoComplete="email" className="h-14 w-full rounded-2xl bg-white px-4 text-base ring-1 ring-[#8b9086]" />
      <button type="submit" className="mt-4 h-14 w-full rounded-full bg-brand text-lg font-bold text-white hover:bg-brand-deep">Continue</button>
      <p role="status" className="mt-4 text-center">{notice && "Accounts aren't connected in this design preview. Your email was not sent anywhere."}</p>
    </form>
  );
}