"use server";

import { createHash } from "node:crypto";
import { redirect, unstable_rethrow } from "next/navigation";
import { friendlyServerError } from "@/lib/errors";
import { batch, one, run } from "@/lib/db";
import { generateSignInCode, newId } from "@/lib/codes";
import { addDaysISO, todayISO } from "@/lib/dates";
import { isEmail } from "@/lib/format";
import { sendMail, signInCodeEmail } from "@/lib/mail";
import { endMemberSession, endOwnerSession, startOwnerSession } from "@/lib/session";

const CODE_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_ATTEMPTS = 5;

export type RequestCodeResult =
  | { ok: true; email: string; resendAt: number }
  | { ok: false; error: string; noAccount?: boolean };

function hashCode(email: string, code: string): string {
  const pepper = process.env.SESSION_SECRET || "wishbook-dev";
  return createHash("sha256").update(`${pepper}:${email}:${code}`).digest("hex");
}

async function requestSignInCodeImpl(input: {
  email: string;
  mode: "signin" | "create";
}): Promise<RequestCodeResult> {
  const email = (input.email || "").trim().toLowerCase();
  if (!isEmail(email)) return { ok: false, error: "Enter a valid email address." };

  const owner = await one<{ id: string }>("SELECT id FROM wb_owners WHERE email = ?", [email]);
  if (!owner && input.mode === "signin") {
    return {
      ok: false,
      noAccount: true,
      error: "There's no wish list for that email yet.",
    };
  }

  const now = Date.now();
  const recent = await one<{ created_at: number }>(
    "SELECT created_at FROM wb_login_codes WHERE email = ? ORDER BY created_at DESC LIMIT 1",
    [email],
  );
  if (recent && now - Number(recent.created_at) < RESEND_COOLDOWN_MS) {
    const wait = Math.ceil((RESEND_COOLDOWN_MS - (now - Number(recent.created_at))) / 1000);
    return { ok: false, error: `Please wait ${wait}s before asking for another code.` };
  }

  const code = generateSignInCode();
  await batch([
    { sql: "UPDATE wb_login_codes SET used = 1 WHERE email = ? AND used = 0", args: [email] },
    {
      sql: "INSERT INTO wb_login_codes (id, email, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
      args: [newId(), email, hashCode(email, code), now + CODE_TTL_MS, now],
    },
  ]);

  try {
    await sendMail(signInCodeEmail(email, code));
  } catch (err) {
    console.error(err);
    return { ok: false, error: "We couldn't send the email. Please try again." };
  }
  return { ok: true, email, resendAt: now + RESEND_COOLDOWN_MS };
}

export type VerifyResult = { ok: false; error: string } | undefined;

async function verifySignInCodeImpl(input: {
  email: string;
  code: string;
  listName?: string;
}): Promise<VerifyResult> {
  const email = (input.email || "").trim().toLowerCase();
  const code = (input.code || "").replace(/\D/g, "");
  if (code.length !== 6) return { ok: false, error: "Enter the 6-digit code from your email." };

  const row = await one<{ id: string; code_hash: string; expires_at: number; attempts: number }>(
    "SELECT id, code_hash, expires_at, attempts FROM wb_login_codes WHERE email = ? AND used = 0 ORDER BY created_at DESC LIMIT 1",
    [email],
  );
  if (!row || Number(row.expires_at) < Date.now()) {
    return { ok: false, error: "That code has expired. Ask for a new one." };
  }
  if (Number(row.attempts) >= MAX_ATTEMPTS) {
    return { ok: false, error: "Too many tries. Ask for a new code." };
  }
  if (row.code_hash !== hashCode(email, code)) {
    await run("UPDATE wb_login_codes SET attempts = attempts + 1 WHERE id = ?", [row.id]);
    const left = MAX_ATTEMPTS - Number(row.attempts) - 1;
    return {
      ok: false,
      error: left > 0 ? `That code isn't right. ${left} ${left === 1 ? "try" : "tries"} left.` : "Too many tries. Ask for a new code.",
    };
  }
  await run("UPDATE wb_login_codes SET used = 1 WHERE id = ?", [row.id]);

  let owner = await one<{ id: string }>("SELECT id FROM wb_owners WHERE email = ?", [email]);
  if (!owner) {
    const ownerId = newId();
    const today = todayISO();
    const name = (input.listName || "").trim().slice(0, 80) || "Our wish list";
    await batch([
      {
        sql: "INSERT INTO wb_owners (id, email, created_at) VALUES (?, ?, ?)",
        args: [ownerId, email, new Date().toISOString()],
      },
      {
        sql: "INSERT INTO wb_wishlists (id, owner_id, name, opens_on, closes_on, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        args: [newId(), ownerId, name, today, addDaysISO(today, 30), new Date().toISOString()],
      },
    ]);
    owner = { id: ownerId };
  }

  await startOwnerSession(owner.id);
  redirect("/dashboard");
}

export async function requestSignInCode(input: {
  email: string;
  mode: "signin" | "create";
}): Promise<RequestCodeResult> {
  try {
    return await requestSignInCodeImpl(input);
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, error: friendlyServerError(err, "requestSignInCode") };
  }
}

export async function verifySignInCode(input: {
  email: string;
  code: string;
  listName?: string;
}): Promise<VerifyResult> {
  try {
    return await verifySignInCodeImpl(input);
  } catch (err) {
    // Lets the redirect to /dashboard through.
    unstable_rethrow(err);
    return { ok: false, error: friendlyServerError(err, "verifySignInCode") };
  }
}

export async function signOut() {
  await endOwnerSession();
  redirect("/");
}

export async function memberSignOut() {
  await endMemberSession();
  redirect("/join");
}
