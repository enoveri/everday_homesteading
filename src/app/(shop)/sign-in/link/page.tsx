import type { Metadata } from "next";
import { LinkForm } from "@/components/link-form";

export const metadata: Metadata = { title: "Get a sign-in link", robots: { index: false } };

export default function LinkPage() {
  return (
    <div className="wrap max-w-lg py-16">
      <h1 className="text-4xl font-extrabold tracking-[-0.04em]">Set up or reset your password</h1>
      <p className="mt-3 text-lg text-muted">For the shop team. Enter your work email and we&apos;ll send you a link to choose a password.</p>
      <LinkForm />
    </div>
  );
}
