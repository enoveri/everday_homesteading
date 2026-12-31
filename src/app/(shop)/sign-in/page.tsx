import type { Metadata } from "next";
import { SignInForm } from "@/components/sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="wrap max-w-lg py-16">
      <h1 className="text-4xl font-extrabold tracking-[-0.04em] md:text-5xl">Sign in or join</h1>
      <p className="mt-3 text-lg text-muted">Keep your basket, saved items and orders together on every device.</p>
      <SignInForm />
    </div>
  );
}