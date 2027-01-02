"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { install, useInstall } from "@/lib/install";
import { can, type StudioUser } from "@/lib/studio/access";
import { changePassword, setOrderEmails } from "@/lib/studio/actions";
import { removePush, savePush } from "@/lib/studio/push-actions";
import { Field, PageHead, Panel, button, input } from "./ui";

const LOST = "That didn't save. Check your connection and try again.";

export function Account({ user, pushKey, emailReady, devices }: { user: StudioUser; pushKey: string | null; emailReady: boolean; devices: string[] }) {
  return (
    <div className="max-w-3xl">
      <PageHead title="My account" />
      <div className="space-y-3">
        <Panel title={user.name} note={user.shared ? undefined : `${user.email}, ${user.role}`}>
          {user.shared && <p>This is the temporary shared login. It stops working once the CEO has set up their own account.</p>}
        </Panel>
        {can(user.access, "orders") && (
          <Panel title="New order alerts">
            <div className="divide-y divide-line">
              <BrowserAlerts pushKey={pushKey} devices={devices} />
              {!user.shared && <EmailAlerts on={user.orderEmails} ready={emailReady} email={user.email} />}
            </div>
          </Panel>
        )}
        <InstallStudio />
        {!user.shared && <Password />}
      </div>
    </div>
  );
}

function InstallStudio() {
  const how = useInstall();
  if (!how) return null;
  return (
    <Panel title="Studio app">
      <Row title="Install the studio" text={how === "iphone" ? "Tap Share in your browser, then choose \"Add to Home Screen\"." : "Open it from your home screen or desktop, like any other app."} error="">
        {how === "button" && <button type="button" onClick={install} className={button.primary}>Install</button>}
      </Row>
    </Panel>
  );
}

/** The studio's own worker. Asking by address could return the shop's, which covers the whole site. */
const studioWorker = async () => (await navigator.serviceWorker.getRegistrations()).find((r) => new URL(r.scope).pathname === "/studio");

/** Notifications can only be turned on once the worker is running. */
function running(registration: ServiceWorkerRegistration) {
  const worker = registration.installing ?? registration.waiting;
  if (registration.active || !worker) return;
  return new Promise<void>((resolve, reject) => {
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated") resolve();
      if (worker.state === "redundant") reject(new Error("The worker didn't start"));
    });
  });
}

function Row({ title, text, error, children }: { title: string; text: string; error: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 py-4 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1 basis-60">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted">{text}</p>
        <p role="alert" className="font-semibold text-offer">{error}</p>
      </div>
      {children}
    </div>
  );
}

function BrowserAlerts({ pushKey, devices }: { pushKey: string | null; devices: string[] }) {
  const [state, setState] = useState<"checking" | "unsupported" | "on" | "off">("checking");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();

  useEffect(() => {
    let current = true;
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported" as const;
      const registration = await studioWorker();
      const subscription = await registration?.pushManager.getSubscription();
      return subscription && Notification.permission === "granted" && devices.includes(subscription.endpoint) ? ("on" as const) : ("off" as const);
    })()
      .catch(() => "off" as const)
      .then((next) => current && setState((was) => (was === "checking" ? next : was)));
    return () => { current = false; };
  }, [devices]);

  const turnOn = () =>
    start(async () => {
      setError("");
      try {
        if ((await Notification.requestPermission()) !== "granted") return setError("Notifications are blocked. Allow them for this site in your browser's settings, then try again.");
        const registration = await navigator.serviceWorker.register("/studio-sw.js", { scope: "/studio" });
        await running(registration);
        const subscription = (await registration.pushManager.getSubscription()) ?? (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushKey! }));
        const { endpoint, keys } = subscription.toJSON();
        const result = await savePush(endpoint!, keys!.p256dh, keys!.auth);
        if (result.error) return setError(result.error);
        setState("on");
      } catch {
        setError("This browser couldn't turn on notifications. Check your connection and try again.");
      }
    });
  const turnOff = () =>
    start(async () => {
      try {
        const registration = await studioWorker();
        const subscription = await registration?.pushManager.getSubscription();
        if (subscription) {
          const result = await removePush(subscription.endpoint);
          if (result.error) return setError(result.error);
          await subscription.unsubscribe();
        }
        setState("off");
      } catch {
        setError(LOST);
      }
    });

  const text = !pushKey ? "Not set up on this site yet."
    : state === "unsupported" ? "This browser can't show them. On an iPhone, add the studio to your Home Screen and open it from there."
    : state === "on" ? "On for this browser, even when the studio is closed."
    : "Get a notification on this device, even when the studio is closed.";
  return (
    <Row title="Browser notifications" text={text} error={error}>
      {pushKey && (state === "on" || state === "off") && (
        <button type="button" disabled={busy} onClick={state === "on" ? turnOff : turnOn} className={state === "on" ? button.plain : button.primary}>{state === "on" ? "Turn off" : "Turn on"}</button>
      )}
    </Row>
  );
}

function EmailAlerts({ on, ready, email }: { on: boolean; ready: boolean; email: string }) {
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const change = () =>
    start(async () => {
      const result = await setOrderEmails(!on).catch(() => ({ error: LOST }));
      setError(result.error ?? "");
    });
  return (
    <Row title="Email" text={!ready ? "Email isn't set up on this site yet." : on ? `On. We email ${email} for each new order.` : "Off"} error={error}>
      {ready && <button type="button" disabled={busy} onClick={change} className={on ? button.plain : button.primary}>{on ? "Turn off" : "Turn on"}</button>}
    </Row>
  );
}

function Password() {
  const [state, action, pending] = useActionState(changePassword, {});
  return (
    <Panel title="Change password" note="This signs you out on your other devices.">
      <form action={action} className="grid gap-4 sm:grid-cols-2">
        <Field label="Current password"><input name="current" type="password" required autoComplete="current-password" className={input} /></Field>
        <Field label="New password" hint="At least 10 characters"><input name="password" type="password" required minLength={10} maxLength={200} autoComplete="new-password" className={input} /></Field>
        <p role={state.error ? "alert" : "status"} className={`self-center font-semibold ${state.error ? "text-offer" : "text-brand"}`}>{state.error ?? (state.done && "Password changed.")}</p>
        <button type="submit" disabled={pending} className={`${button.primary} sm:justify-self-end`}>{pending ? "Changing" : "Change password"}</button>
      </form>
    </Panel>
  );
}
