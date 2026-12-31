import type { Metadata } from "next";
import { SignInForm } from "@/components/sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="wrap max-w-lg py-16">
      <h1 className="text-4xl font-extrabold tracking-[-0.04em] md:text-5xl">Sign in</h1>
      <p className="mt-3 text-lg text-muted">For the shop team while we test. Customer accounts are coming.</p>
      <SignInForm />
    </div>
  );
}