import type { ShopSettings } from "@/lib/settings";

/** Phone and emails from the studio's settings. Renders nothing until one is set. */
export function ContactLinks({ settings, className = "", link = "" }: { settings: ShopSettings; className?: string; link?: string }) {
  const { phone, contactEmail, supportEmail } = settings;
  const rows = [
    phone && { label: "Call", href: `tel:${phone.replace(/[^\d+]/g, "")}`, text: phone },
    contactEmail && { label: "Questions", href: `mailto:${contactEmail}`, text: contactEmail },
    supportEmail && { label: "Order help", href: `mailto:${supportEmail}`, text: supportEmail },
  ].filter((row) => !!row);
  if (!rows.length) return null;
  return (
    <ul className={className}>
      {rows.map((r) => (
        <li key={r.label} className="break-words py-1">{r.label}: <a href={r.href} className={`font-semibold underline-offset-4 hover:underline ${link}`}>{r.text}</a></li>
      ))}
    </ul>
  );
}
