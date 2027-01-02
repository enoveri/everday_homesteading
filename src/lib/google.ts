type GoogleId = {
  initialize(options: { client_id: string; callback: (response: { credential: string }) => void; use_fedcm_for_prompt: boolean; cancel_on_tap_outside: boolean }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
  prompt(): void;
  cancel(): void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let loading: Promise<GoogleId> | null = null;
let onCredential: (credential: string) => void = () => {};

/** Loads Google's sign-in script once. The latest caller receives the sign-in. */
export function loadGoogle(clientId: string, callback: (credential: string) => void) {
  onCredential = callback;
  loading ??= new Promise<GoogleId>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      const id = window.google?.accounts.id;
      if (!id) return reject(new Error("Google sign-in didn't load"));
      id.initialize({ client_id: clientId, callback: (r) => onCredential(r.credential), use_fedcm_for_prompt: true, cancel_on_tap_outside: false });
      resolve(id);
    };
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("Google sign-in didn't load"));
    };
    document.head.append(script);
  });
  return loading;
}
