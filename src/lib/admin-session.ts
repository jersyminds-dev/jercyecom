import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "jerzova_admin_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7;

function getSigningSecret(): string | undefined {
  const secret =
    process.env["ADMIN_SESSION_SECRET"] ??
    (process.env["NODE_ENV"] === "development" ? process.env["MONGODB_URI"] : undefined);
  return secret && secret.length >= 32 ? secret : undefined;
}

export function isAdminAuthConfigured(): boolean {
  const hasUsername = Boolean(process.env["ADMIN_USERNAME"]);
  const hasPassword = Boolean(process.env["ADMIN_PASSWORD"]);
  const hasCredentials =
    (hasUsername && hasPassword) ||
    (!hasUsername && !hasPassword && process.env["NODE_ENV"] === "development");
  return hasCredentials && Boolean(getSigningSecret());
}

export function verifyAdminCredentials(username: string, password: string): boolean | null {
  const configuredUsername = process.env["ADMIN_USERNAME"];
  const configuredPassword = process.env["ADMIN_PASSWORD"];

  if (configuredUsername || configuredPassword) {
    if (!configuredUsername || !configuredPassword) return null;
    return (
      username.trim().toLowerCase() === configuredUsername.trim().toLowerCase() &&
      password === configuredPassword
    );
  }

  if (process.env["NODE_ENV"] === "development") {
    return username.trim().toLowerCase() === "admin" && password === "admin@123";
  }

  return null;
}

function getSigningKey(): Buffer | null {
  const secret = getSigningSecret();
  if (!secret) return null;
  return createHash("sha256").update(`jerzova-admin-session:${secret}`).digest();
}

function createSessionToken(): string {
  const key = getSigningKey();
  if (!key) throw new Error("ADMIN_SESSION_SECRET is not configured.");
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS;
  const payload = String(expiresAt);
  const signature = createHmac("sha256", key).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function isValidSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const key = getSigningKey();
  if (!key) return false;
  const [expiresAt, signature, extra] = token.split(".");
  if (!expiresAt || !signature || extra !== undefined || !/^\d+$/.test(expiresAt)) return false;
  if (Number(expiresAt) <= Math.floor(Date.now() / 1000)) return false;

  const expected = createHmac("sha256", key).update(expiresAt).digest();
  const actual = Buffer.from(signature, "base64url");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function hasAdminSession(): Promise<boolean> {
  const cookieStore = await cookies();
  return isValidSessionToken(cookieStore.get(COOKIE_NAME)?.value);
}

export async function setAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, createSessionToken(), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_DURATION_SECONDS,
    path: "/",
  });
}

export async function clearAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
