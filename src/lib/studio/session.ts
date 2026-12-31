import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Temporary sign-in for testing: one studio account whose details come from
 * environment variables. Replace it with real accounts and roles in Neon
 * before any real records are connected. With no variables set, or weak ones,
 * nobody can sign in.
 */
export const SESSION_COOKIE = "studio_session";
export const SESSION_SECONDS = 8 * 60 * 60;

function settings() {
  const email = process.env.STUDIO_TEST_EMAIL?.trim().toLowerCase();
  const password = process.env.STUDIO_TEST_PASSWORD;
  const secret = process.env.STUDIO_SESSION_SECRET;
  if (!email || !password || password.length < 12 || !secret || secret.length < 32) return null;
  return { email, password, secret };
}

export const signInReady = () => settings() !== null;

const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export function checkCredentials(email: string, password: string) {
  const s = settings();
  if (!s) return false;
  const emailOk = same(email.trim().toLowerCase(), s.email);
  const passwordOk = same(password, s.password);
  return emailOk && passwordOk;
}

// The password is part of the signature, so changing it ends every session.
const sign = (expires: string, s: { password: string; secret: string }) =>
  createHmac("sha256", s.secret).update(`${expires}:${s.password}`).digest("base64url");

export function createSession() {
  const s = settings();
  if (!s) throw new Error("Studio sign-in is not configured.");
  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  return `${expires}.${sign(expires, s)}`;
}

export function validSession(token: string | undefined) {
  const s = settings();
  if (!s || !token) return false;
  const [expires, signature, extra] = token.split(".");
  if (!expires || !signature || extra !== undefined) return false;
  return same(signature, sign(expires, s)) && Number(expires) > Date.now();
}
