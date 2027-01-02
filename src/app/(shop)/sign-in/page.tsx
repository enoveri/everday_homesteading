import type { Metadata } from "next";
import Link from "next/link";
import { GoogleButton } from "@/components/google-sign-in";
import { SignInForm } from "@/components/sign-in-form";
import { googleClientId } from "@/lib/customer";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  const clientId = googleClientId();
  return (
    <div className="wrap max-w-lg py-16">
      <h1 className="text-4xl font-extrabold tracking-[-0.04em] md:text-5xl">Sign in</h1>
      {clientId && (
        <>
          <p className="mb-6 mt-3 text-lg text-muted">See your past orders and check out faster. You can also order without an account.</p>
          <GoogleButton clientId={clientId} />
        </>
      )}
      <section className={clientId ? "mt-8 border-t border-line pt-8" : "mt-3"}>
        <h2 className="text-xl font-bold">For the shop team</h2>
        <SignInForm />
        <p className="mt-5 text-center"><Link href="/sign-in/link" className="font-semibold text-brand underline underline-offset-4">First time here, or forgot your password?</Link></p>
      </section>
    </div>
  );
}
