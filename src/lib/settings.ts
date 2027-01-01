import { ugandanMobile, type PayMethod } from "./orders";

/** Delivery fee in whole Uganda shillings; 0 means free. */
export type DeliveryArea = { name: string; fee: number };
type PayTo = { number: string; name: string };

/** Everything here is shown to shoppers, so never add anything private. */
export type ShopSettings = {
  mtn: PayTo;
  airtel: PayTo;
  phone: string;
  contactEmail: string;
  supportEmail: string;
  areas: DeliveryArea[];
};

export const NO_SETTINGS: ShopSettings = {
  mtn: { number: "", name: "" },
  airtel: { number: "", name: "" },
  phone: "",
  contactEmail: "",
  supportEmail: "",
  areas: [],
};

export const MAX_AREAS = 300;
const MAX_FEE = 5_000_000;

const plain = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

/** The fee for a place, or null when it isn't on the list and is agreed by phone. */
export const feeFor = (areas: DeliveryArea[], place: string) => areas.find((a) => plain(a.name) === plain(place))?.fee ?? null;

/** Where to send mobile money, or null until that number is set. */
export function payTo(settings: ShopSettings, method: PayMethod): PayTo | null {
  const to = method === "MTN MoMo" ? settings.mtn : method === "Airtel Money" ? settings.airtel : null;
  return to?.number && to.name ? to : null;
}

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "");
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;

/** Checks and tidies what the studio sends before it is saved. */
export function checkSettings(input: unknown): { settings: ShopSettings; error?: undefined } | { error: string } {
  const raw = (input ?? {}) as Partial<ShopSettings>;
  const settings = { ...NO_SETTINGS };
  for (const [key, label] of [["mtn", "MTN"], ["airtel", "Airtel"]] as const) {
    const number = text(raw[key]?.number, 30);
    const name = text(raw[key]?.name, 60);
    if (!number && !name) continue;
    if (!number || !name) return { error: `Fill in both the ${label} number and its registered name, or leave both empty.` };
    const mobile = ugandanMobile(number);
    if (!mobile && !/^\d{4,10}$/.test(number)) return { error: `Check the ${label} number. Use a mobile number or a merchant code.` };
    settings[key] = { number: mobile ? mobile.replace(/^\+256(\d{3})(\d{3})(\d{3})$/, "0$1 $2 $3") : number, name };
  }
  settings.phone = text(raw.phone, 30);
  if (settings.phone && !/^\+?[\d ()-]{7,20}$/.test(settings.phone)) return { error: "Check the contact phone number." };
  settings.contactEmail = text(raw.contactEmail, 120);
  settings.supportEmail = text(raw.supportEmail, 120);
  if (settings.contactEmail && !EMAIL.test(settings.contactEmail)) return { error: "Check the contact email." };
  if (settings.supportEmail && !EMAIL.test(settings.supportEmail)) return { error: "Check the support email." };
  if (!Array.isArray(raw.areas) || raw.areas.length > MAX_AREAS) return { error: `Use up to ${MAX_AREAS} delivery locations.` };
  const seen = new Set<string>();
  settings.areas = [];
  for (const area of raw.areas) {
    const name = text(area?.name, 60);
    if (name.length < 2) return { error: "Give every delivery location a name, or remove the empty one." };
    if (!Number.isInteger(area.fee) || area.fee < 0 || area.fee > MAX_FEE) return { error: `Enter a delivery fee for ${name}. Use 0 for free delivery.` };
    if (seen.has(plain(name))) return { error: `${name} is on the list twice.` };
    seen.add(plain(name));
    settings.areas.push({ name, fee: area.fee });
  }
  settings.areas.sort((a, b) => a.name.localeCompare(b.name));
  return { settings };
}

/** Suggestions while typing a location. Any other name works too. */
export const PLACES = [
  // In and around Kampala
  "Kampala Central", "Bugolobi", "Bukoto", "Bunga", "Busega", "Bwaise", "Buziga", "Ggaba", "Kabalagala", "Kamwokya", "Kansanga", "Kasubi", "Katwe", "Kawempe", "Kisaasi", "Kololo", "Kyaliwajjala", "Kyanja", "Kyebando", "Lubaga", "Lugogo", "Luzira", "Makerere", "Makindye", "Mbuya", "Mengo", "Mulago", "Munyonyo", "Muyenga", "Naguru", "Najjera", "Nakasero", "Nakawa", "Namugongo", "Namuwongo", "Nateete", "Nansana", "Naalya", "Nsambya", "Ntinda", "Wandegeya",
  "Bweyogerere", "Entebbe", "Gayaza", "Kajjansi", "Kasangati", "Kira", "Kyengera", "Lubowa", "Matugga", "Mukono", "Seeta", "Wakiso",
  // Towns across Uganda
  "Adjumani", "Apac", "Arua", "Bugiri", "Buikwe", "Bundibugyo", "Bushenyi", "Busia", "Fort Portal", "Gulu", "Hoima", "Ibanda", "Iganga", "Isingiro", "Jinja", "Kabale", "Kabarole", "Kaberamaido", "Kamuli", "Kapchorwa", "Kasese", "Kayunga", "Kiboga", "Kiruhura", "Kiryandongo", "Kisoro", "Kitgum", "Koboko", "Kotido", "Kumi", "Kyenjojo", "Kyotera", "Lira", "Lugazi", "Luweero", "Lyantonde", "Masaka", "Masindi", "Mayuge", "Mbale", "Mbarara", "Mityana", "Moroto", "Moyo", "Mpigi", "Mubende", "Nakasongola", "Nebbi", "Njeru", "Ntungamo", "Pader", "Pakwach", "Pallisa", "Rakai", "Rukungiri", "Sembabule", "Sironko", "Soroti", "Tororo", "Yumbe",
];
