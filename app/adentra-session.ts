import { env } from "cloudflare:workers";
import { headers } from "next/headers";

const COOKIE_NAME = "adentra_session";
const SESSION_SECONDS = 60 * 60 * 8;
const ITERATIONS = 310_000;
const encoder = new TextEncoder();

export type AdentraRole = "admin" | "recruiter" | "manager";
export type AdentraSession = { userId: string; email: string; name: string; role: AdentraRole };

function toBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function signature(value: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toBase64Url(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value))));
}

function constantTimeEqual(left: string, right: string) {
  let difference = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index++) difference |= (left.charCodeAt(index) || 0) ^ (right.charCodeAt(index) || 0);
  return difference === 0;
}

export async function verifyPassword(password: string, storedHash: string) {
  try {
    const [algorithm, rounds, saltValue, expectedValue] = storedHash.split("$");
    const iterations = Number(rounds);
    if (algorithm !== "pbkdf2-sha256" || !Number.isInteger(iterations) || iterations < 100_000 || iterations > 1_000_000) return false;
    const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const result = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromBase64Url(saltValue), iterations }, key, 256));
    return constantTimeEqual(toBase64Url(result), expectedValue);
  } catch {
    return false;
  }
}

export async function createSession(userId: string, profile: { email: string; name: string; role: AdentraRole }) {
  const secret = env.ADENTRA_SESSION_SECRET;
  if (!secret) throw new Error("O acesso ao Adentra ainda não foi configurado.");
  const payload = toBase64Url(encoder.encode(JSON.stringify({ sub: userId, email: profile.email, name: profile.name, role: profile.role, exp: Date.now() + SESSION_SECONDS * 1000 })));
  const token = `${payload}.${await signature(payload, secret)}`;
  return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_SECONDS}`;
}

export async function getAdentraSession(userId: string): Promise<AdentraSession | null> {
  const requestHeaders = await headers();
  const cookies = requestHeaders.get("cookie") ?? "";
  const token = cookies.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE_NAME}=`))?.slice(COOKIE_NAME.length + 1);
  const secret = env.ADENTRA_SESSION_SECRET;
  if (!token || !secret) return null;
  try {
    const [payload, suppliedSignature] = token.split(".");
    if (!payload || !suppliedSignature || !constantTimeEqual(await signature(payload, secret), suppliedSignature)) return null;
    const session = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as { sub?: string; email?: string; name?: string; role?: string; exp?: number };
    if (session.sub !== userId || typeof session.email !== "string" || typeof session.name !== "string" || !["admin", "recruiter", "manager"].includes(session.role ?? "") || Number(session.exp) <= Date.now()) return null;
    return { userId, email: session.email, name: session.name, role: session.role as AdentraRole };
  } catch {
    return null;
  }
}

export async function hasAdentraSession(userId: string) {
  return Boolean(await getAdentraSession(userId));
}

export function clearedSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}
