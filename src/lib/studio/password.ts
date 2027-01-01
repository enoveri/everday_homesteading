import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

export const MIN_PASSWORD = 10;

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, 32, { N: 16384, r: 8, p: 5 }, (error, key) => (error ? reject(error) : resolve(key))),
  );

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64url")}.${(await derive(password, salt)).toString("base64url")}`;
}

/** Does the same work when there is no account, so timing doesn't reveal who has one. */
export async function checkPassword(password: string, stored: string | null | undefined) {
  const [salt, key] = (stored ?? "").split(".");
  const found = await derive(password, Buffer.from(salt || "no-account-here!", "base64url"));
  const expected = Buffer.from(key ?? "", "base64url");
  return expected.length === found.length && timingSafeEqual(expected, found);
}

export const passwordProblem = (password: string) =>
  password.length < MIN_PASSWORD ? `Use at least ${MIN_PASSWORD} characters.` : password.length > 200 ? "Use a shorter password." : null;

/** Only the fingerprint is stored, so a database leak doesn't reveal working invite links. */
export const newInvite = () => {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: inviteHash(token) };
};
export const inviteHash = (token: string) => createHash("sha256").update(token).digest("hex");
