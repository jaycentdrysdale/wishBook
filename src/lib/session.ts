import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { one } from "./db";

const OWNER_COOKIE = "wb_owner";
const MEMBER_COOKIE = "wb_member";
const OWNER_DAYS = 30;
const MEMBER_DAYS = 60;

const DEV_SECRET = "wishbook-local-dev-secret-change-me-in-production";

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET must be set in production.");
    }
    return new TextEncoder().encode(DEV_SECRET);
  }
  return new TextEncoder().encode(secret);
}

async function sign(payload: Record<string, string>, days: number): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${days}d`)
    .sign(secretKey());
}

async function verify(token: string | undefined): Promise<Record<string, unknown> | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    return payload as Record<string, unknown>;
  } catch {
    return null;
  }
}

function cookieOptions(days: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: days * 86_400,
  };
}

/* ---------- Owner ---------- */

export type OwnerSession = { ownerId: string; email: string };

export async function startOwnerSession(ownerId: string) {
  const token = await sign({ kind: "owner", ownerId }, OWNER_DAYS);
  (await cookies()).set(OWNER_COOKIE, token, cookieOptions(OWNER_DAYS));
}

export async function getOwnerSession(): Promise<OwnerSession | null> {
  const payload = await verify((await cookies()).get(OWNER_COOKIE)?.value);
  if (!payload || payload.kind !== "owner" || typeof payload.ownerId !== "string") return null;
  const owner = await one<{ id: string; email: string }>(
    "SELECT id, email FROM wb_owners WHERE id = ?",
    [payload.ownerId],
  );
  return owner ? { ownerId: owner.id, email: owner.email } : null;
}

export async function endOwnerSession() {
  (await cookies()).delete(OWNER_COOKIE);
}

/* ---------- Member ---------- */

export type MemberSession = { memberId: string };

export async function startMemberSession(memberId: string, accessCode: string) {
  // The code is part of the token so regenerating a member's code signs them out.
  const token = await sign({ kind: "member", memberId, code: accessCode }, MEMBER_DAYS);
  (await cookies()).set(MEMBER_COOKIE, token, cookieOptions(MEMBER_DAYS));
}

export async function getMemberSession(): Promise<MemberSession | null> {
  const payload = await verify((await cookies()).get(MEMBER_COOKIE)?.value);
  if (!payload || payload.kind !== "member" || typeof payload.memberId !== "string") return null;
  const member = await one<{ id: string; access_code: string }>(
    "SELECT id, access_code FROM wb_members WHERE id = ?",
    [payload.memberId],
  );
  if (!member || member.access_code !== payload.code) return null;
  return { memberId: member.id };
}

export async function endMemberSession() {
  (await cookies()).delete(MEMBER_COOKIE);
}
