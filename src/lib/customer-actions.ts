"use server";

import { createRemoteJWKSet, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { CUSTOMER_COOKIE, CUSTOMER_SECONDS, createCustomerSession, googleClientId } from "./customer";
import { NAME_COOKIE } from "./customer-name";
import { sql } from "./db";

const FAILED = { error: "Google sign-in didn't work. Please try again." };
const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

/** Checks the signed note Google gives the browser, then signs the customer in. */
export async function customerSignIn(credential: string): Promise<{ error?: string }> {
  const audience = googleClientId();
  if (!audience || !sql || typeof credential !== "string" || credential.length > 5000) return FAILED;
  try {
    const { payload } = await jwtVerify(credential, googleKeys, {
      audience,
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      algorithms: ["RS256"],
      requiredClaims: ["sub", "exp", "iat"],
      clockTolerance: 30,
    });
    const email = typeof payload.email === "string" ? payload.email.toLowerCase().slice(0, 254) : "";
    if (!payload.sub || !email || payload.email_verified !== true) return FAILED;
    const name = (typeof payload.name === "string" ? payload.name.trim().slice(0, 80) : "") || email.split("@")[0].slice(0, 80);
    // Google's ID for the person never changes; their email can. The name is kept, as they may have changed it at checkout.
    const [customer] = await sql`
      insert into customers (google_id, email, name) values (${payload.sub}, ${email}, ${name})
      on conflict (google_id) do update set email = excluded.email, last_sign_in = now()
      returning id::text, name`;
    const shared = { sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: CUSTOMER_SECONDS } as const;
    const jar = await cookies();
    jar.set(CUSTOMER_COOKIE, createCustomerSession(customer.id), { ...shared, httpOnly: true });
    // Only for greeting them in the header. It proves nothing, so the server never reads it.
    jar.set(NAME_COOKIE, customer.name.split(" ")[0], shared);
  } catch (error) {
    // Only the reason: the full error can hold the person's details.
    console.error("customerSignIn failed", (error as { code?: string }).code ?? (error as Error).name);
    return FAILED;
  }
  return {};
}

export async function customerSignOut() {
  const jar = await cookies();
  jar.delete(CUSTOMER_COOKIE);
  jar.delete(NAME_COOKIE);
}
