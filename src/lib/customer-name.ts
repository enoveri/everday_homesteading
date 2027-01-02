export const NAME_COOKIE = "shop_name";

const listeners = new Set<() => void>();

/** Tells the header that someone signed in or out. */
export const nameChanged = () => listeners.forEach((listener) => listener());

export function subscribeToName(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** The signed-in customer's first name, or "". For display only. */
export function readName() {
  const found = document.cookie.split("; ").find((c) => c.startsWith(`${NAME_COOKIE}=`));
  if (!found) return "";
  try {
    return decodeURIComponent(found.slice(NAME_COOKIE.length + 1));
  } catch {
    return "";
  }
}
