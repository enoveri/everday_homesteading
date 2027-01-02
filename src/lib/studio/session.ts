import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signed session cookies. This file only proves a cookie is genuine and in
 * date; guard.ts then checks the person is still on the team.
 *
 * The shared login from STUDIO_TEST_EMAIL and STUDIO_TEST_PASSWORD exists to
 * look around before launch. guard.ts refuses it once the CEO has an account.
 */
export const SESSION_COOKIE = "studio_session";
export const SESSION_SECONDS = 8 * 60 * 60;
export const SHARED = "shared";

function secret() {
  const value = process.env.STUDIO_SESSION_SECRET;
  return value && value.length >= 32 ? value : null;
}

function sharedLogin() {
  const email = process.env.STUDIO_TEST_EMAIL?.trim().toLowerCase();
  const password = process.env.STUDIO_TEST_PASSWORD;
  return email && password && password.length >= 12 ? { email, password } : null;
}

export const signInReady = () => secret() !== null;

const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export function checkShared(email: string, password: string) {
  const s = sharedLogin();
  if (!s) return false;
  const emailOk = same(email.trim().toLowerCase(), s.email);
  const passwordOk = same(password, s.password);
  return emailOk && passwordOk;
}

function sign(payload: string, id: string) {
  const key = secret();
  if (!key) return null;
  // The shared password is part of its signature, so changing it ends those sessions.
  const extra = id === SHARED ? sharedLogin()?.password : "";
  return extra === undefined ? null : createHmac("sha256", key).update(`${payload}:${extra}`).digest("base64url");
}

/** version is the person's session_version, which changes with their password. */
export function createSession(id: string, version: number) {
  const payload = `${id}.${version}.${Date.now() + SESSION_SECONDS * 1000}`;
  const signature = sign(payload, id);
  if (!signature) throw new Error("Studio sign-in is not configured.");
  return `${payload}.${signature}`;
}

export function readSession(token: string | undefined) {
  const parts = token?.split(".") ?? [];
  if (parts.length !== 4) return null;
  const [id, version, expires, signature] = parts;
  const expected = sign(`${id}.${version}.${expires}`, id);
  if (!expected || !same(signature, expected) || !(Number(expires) > Date.now())) return null;
  return { id, version: Number(version) };
}
