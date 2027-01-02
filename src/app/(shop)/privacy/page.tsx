import type { Metadata } from "next";
import { ContactLinks } from "@/components/contact-links";
import { shopSettings } from "@/lib/db";

export const metadata: Metadata = { title: "Privacy" };

// Keep this true: change it whenever the shop starts storing or sharing something new.
const SECTIONS: [string, string[]][] = [
  ["What we keep", [
    "When you order: your name, phone number, delivery location and directions, any note you add, what you bought and how you chose to pay. If you pay by mobile money, we also keep the transaction ID you send us. We never ask for your PIN.",
    "When you sign in with Google: your name, email address and the ID Google uses for your account. We don't see your Google password, and we don't keep your picture.",
    "To stop fake orders, we keep a scrambled code made from your internet address, not the address itself.",
  ]],
  ["How we use it", [
    "To deliver your order, call you about it, confirm payment, show you your past orders and fill in checkout next time. We don't sell your details or use them for advertising.",
  ]],
  ["Who else handles it", [
    "Our team and the people who deliver your order see what they need to do their job.",
    "These companies run parts of the shop for us: Vercel (website), Neon (database, stored in the European Union), Resend (order emails to our team) and Google (sign-in). Some of them work outside Uganda.",
  ]],
  ["On your device", [
    "Your basket, saved items and links to orders placed without signing in stay in your browser. If you sign in, we use two cookies to keep you signed in for up to 30 days. Google may set its own cookies when its sign-in button or window appears.",
  ]],
  ["How long we keep it", [
    "We keep your account until you ask us to remove it. We keep orders as business records for as long as we need them for accounts, refunds and the law.",
  ]],
  ["Your choices", [
    "You can order without an account. You can ask us for a copy of your details, or to correct or delete them. You can also remove our access in your Google account settings.",
  ]],
];

export default async function PrivacyPage() {
  const settings = await shopSettings();
  const reachable = settings.phone || settings.contactEmail || settings.supportEmail;
  return (
    <div className="wrap max-w-2xl pt-10">
      <h1 className="text-4xl font-extrabold tracking-[-0.04em]">Privacy</h1>
      <p className="mt-2 text-muted">How Everyday Homesteading looks after your details. Updated 2 January 2027.</p>
      {SECTIONS.map(([title, paragraphs]) => (
        <section key={title} className="mt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">{title}</h2>
          {paragraphs.map((p) => <p key={p} className="mt-2">{p}</p>)}
        </section>
      ))}
      <section className="mt-8">
        <h2 className="text-2xl font-extrabold tracking-tight">Contact us</h2>
        {reachable
          ? <ContactLinks settings={settings} className="mt-2" link="text-brand" />
          : <p className="mt-2">Email <a href="mailto:ellalifeorg@gmail.com" className="font-semibold text-brand underline-offset-4 hover:underline">ellalifeorg@gmail.com</a>.</p>}
      </section>
    </div>
  );
}
