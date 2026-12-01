import { headers } from "next/headers";
import { demoProfileByEmail } from "../lib/demo-profiles";

const COOKIE_NAME = "adentra_session";
const SESSION_SECONDS = 60 * 60 * 8;
const encoder = new TextEncoder();

export type AdentraRole = "admin" | "recruiter" | "manager";
export type AdentraSession = { userId: string; email: string; name: string; role: AdentraRole };

function toBase64Url(bytes: Uint8Array) {
  return Buffer.from(bytes).toString("base64url");
}

function fromBase64Url(value: string) {
  return Buffer.from(value, "base64url");
}

async function signature(value: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toBase64Url(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value))));
}

function constantTimeEqual(left: string, right: string) {
  let difference = left.length ^ right.length;
  for (let index = 0; index < Math.max(left.length, right.length); index++) {
    difference |= (left.charCodeAt(index) || 0) ^ (right.charCodeAt(index) || 0);
  }
  return difference === 0;
}

export async function createSession(profile: { id: string; email: string; name: string; role: AdentraRole }) {
  const secret = process.env.ADENTRA_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("O acesso ao Adentra ainda não foi configurado.");
  const payload = toBase64Url(encoder.encode(JSON.stringify({ sub: profile.id, email: profile.email, role: profile.role, exp: Date.now() + SESSION_SECONDS * 1000 })));
  const token = `${payload}.${await signature(payload, secret)}`;
  return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`;
}

export async function getAdentraSession(): Promise<AdentraSession | null> {
  const requestHeaders = await headers();
  const cookies = requestHeaders.get("cookie") ?? "";
  const token = cookies.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE_NAME}=`))?.slice(COOKIE_NAME.length + 1);
  const secret = process.env.ADENTRA_SESSION_SECRET;
  if (!token || !secret || secret.length < 32) return null;
  try {
    const [payload, suppliedSignature] = token.split(".");
    if (!payload || !suppliedSignature || !constantTimeEqual(await signature(payload, secret), suppliedSignature)) return null;
    const session = JSON.parse(fromBase64Url(payload).toString("utf8")) as { sub?: string; email?: string; role?: string; exp?: number };
    const profile = typeof session.email === "string" ? demoProfileByEmail(session.email) : null;
    if (!profile || session.sub !== profile.id || session.role !== profile.role || Number(session.exp) <= Date.now()) return null;
    return { userId: profile.id, email: profile.email, name: profile.name, role: profile.role };
  } catch {
    return null;
  }
}

export function clearedSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}
