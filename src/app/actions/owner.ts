"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { batch, one, run } from "@/lib/db";
import { generateAccessCode, isValidAccessCode, newId, normalizeAccessCode } from "@/lib/codes";
import { isISODate, longDate, todayISO, addDaysISO } from "@/lib/dates";
import { isEmail, parsePrice } from "@/lib/format";
import {
  MAX_CATEGORIES,
  getCategories,
  getMember,
  getMembers,
  getWishlistByOwner,
  type Member,
  type Wishlist,
} from "@/lib/data";
import { appUrl, inviteEmail, sendMail } from "@/lib/mail";
import { getOwnerSession } from "@/lib/session";

export type ActionResult = { ok: true; message?: string; ids?: string[] } | { ok: false; error: string };

async function requireOwnerList(): Promise<{ ownerId: string; email: string; list: Wishlist }> {
  const session = await getOwnerSession();
  if (!session) redirect("/");
  let list = await getWishlistByOwner(session.ownerId);
  if (!list) {
    const today = todayISO();
    await run(
      "INSERT INTO wb_wishlists (id, owner_id, name, opens_on, closes_on, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      [newId(), session.ownerId, "Our wish list", today, addDaysISO(today, 30), new Date().toISOString()],
    );
    list = (await getWishlistByOwner(session.ownerId))!;
  }
  return { ...session, list };
}

/* ---------------- Wish list details + categories ---------------- */

export type CategoryInput = {
  id?: string;
  name: string;
  minPrice: string;
  maxPrice: string;
  active: boolean;
};

export async function saveWishlist(input: {
  name: string;
  email: string;
  opensOn: string;
  closesOn: string;
  categories: CategoryInput[];
}): Promise<ActionResult> {
  const { ownerId, email: currentEmail, list } = await requireOwnerList();

  const name = (input.name || "").trim();
  const email = (input.email || "").trim().toLowerCase();
  if (!name) return { ok: false, error: "Give your wish list a name." };
  if (name.length > 80) return { ok: false, error: "Keep the wish list name under 80 characters." };
  if (!isEmail(email)) return { ok: false, error: "Enter a valid account owner email." };
  if (!isISODate(input.opensOn) || !isISODate(input.closesOn)) {
    return { ok: false, error: "Pick both an opening and a closing date." };
  }
  if (input.closesOn < input.opensOn) {
    return { ok: false, error: "The closing date must be on or after the opening date." };
  }
  if (email !== currentEmail) {
    const taken = await one("SELECT id FROM wb_owners WHERE email = ? AND id <> ?", [email, ownerId]);
    if (taken) return { ok: false, error: "Another account already uses that email." };
  }

  const cats = input.categories || [];
  if (cats.length > MAX_CATEGORIES) {
    return { ok: false, error: `A wish list can have up to ${MAX_CATEGORIES} categories.` };
  }
  const parsed: { id?: string; name: string; min: number | null; max: number | null; active: boolean }[] = [];
  for (const [i, c] of cats.entries()) {
    const cname = (c.name || "").trim();
    if (!cname) return { ok: false, error: `Category ${i + 1} needs a name.` };
    if (cname.length > 40) return { ok: false, error: `Keep "${cname.slice(0, 20)}…" under 40 characters.` };
    const min = parsePrice(c.minPrice);
    const max = parsePrice(c.maxPrice);
    if (min === null || max === null) return { ok: false, error: `Check the prices for "${cname}".` };
    if (min !== undefined && max !== undefined && min > max) {
      return { ok: false, error: `In "${cname}", the min price is higher than the max price.` };
    }
    parsed.push({ id: c.id, name: cname, min: min ?? null, max: max ?? null, active: Boolean(c.active) });
  }

  const existing = await getCategories(list.id);
  const existingIds = new Set(existing.map((c) => c.id));
  const keepIds = new Set(parsed.filter((c) => c.id && existingIds.has(c.id)).map((c) => c.id!));

  const stmts: { sql: string; args: (string | number | null)[] }[] = [
    {
      sql: "UPDATE wb_wishlists SET name = ?, opens_on = ?, closes_on = ? WHERE id = ?",
      args: [name, input.opensOn, input.closesOn, list.id],
    },
    { sql: "UPDATE wb_owners SET email = ? WHERE id = ?", args: [email, ownerId] },
  ];
  for (const c of existing) {
    if (!keepIds.has(c.id)) {
      stmts.push({ sql: "DELETE FROM wb_gifts WHERE category_id = ?", args: [c.id] });
      stmts.push({ sql: "DELETE FROM wb_categories WHERE id = ?", args: [c.id] });
    }
  }
  const savedIds: string[] = [];
  parsed.forEach((c, position) => {
    if (c.id && keepIds.has(c.id)) {
      savedIds.push(c.id);
      stmts.push({
        sql: "UPDATE wb_categories SET name = ?, min_price = ?, max_price = ?, active = ?, position = ? WHERE id = ? AND wishlist_id = ?",
        args: [c.name, c.min, c.max, c.active ? 1 : 0, position, c.id, list.id],
      });
    } else {
      const id = newId();
      savedIds.push(id);
      stmts.push({
        sql: "INSERT INTO wb_categories (id, wishlist_id, name, min_price, max_price, active, position) VALUES (?, ?, ?, ?, ?, ?, ?)",
        args: [id, list.id, c.name, c.min, c.max, c.active ? 1 : 0, position],
      });
    }
  });

  await batch(stmts);
  refresh();
  return { ok: true, message: "Changes saved.", ids: savedIds };
}

/* ---------------- Members ---------------- */

export type MemberInput = {
  name: string;
  email: string;
  phone: string;
  accessCode: string;
};

function validateMember(input: MemberInput): { error: string } | { value: MemberInput } {
  const name = (input.name || "").trim();
  const email = (input.email || "").trim().toLowerCase();
  const phone = (input.phone || "").trim();
  const accessCode = normalizeAccessCode(input.accessCode || "");
  if (!name) return { error: "Enter the member's name." };
  if (name.length > 60) return { error: "Keep the name under 60 characters." };
  if (!isEmail(email)) return { error: "Enter a valid email address." };
  if (phone.length > 30) return { error: "That phone number looks too long." };
  if (!isValidAccessCode(accessCode)) return { error: "The access code must be 5 letters or numbers." };
  return { value: { name, email, phone, accessCode } };
}

async function codeTaken(code: string, exceptMemberId?: string): Promise<boolean> {
  const row = await one<{ id: string }>("SELECT id FROM wb_members WHERE access_code = ?", [code]);
  return Boolean(row && row.id !== exceptMemberId);
}

async function uniqueCode(): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const code = generateAccessCode();
    if (!(await codeTaken(code))) return code;
  }
  throw new Error("Could not generate a unique access code.");
}

async function deliverInvite(list: Wishlist, member: Member): Promise<void> {
  const base = await appUrl();
  await sendMail(
    inviteEmail({
      to: member.email,
      memberName: member.name,
      listName: list.name,
      code: member.accessCode,
      link: `${base}/join/${list.id}?code=${member.accessCode}`,
      closesOn: longDate(list.closesOn),
    }),
  );
  if (member.status !== "joined") {
    await run("UPDATE wb_members SET status = 'invited' WHERE id = ?", [member.id]);
  }
}

export async function suggestAccessCode(): Promise<string> {
  await requireOwnerList();
  return uniqueCode();
}

export async function addMember(input: MemberInput & { sendNow: boolean }): Promise<ActionResult> {
  const { list } = await requireOwnerList();
  const v = validateMember(input);
  if ("error" in v) return { ok: false, error: v.error };
  if (await codeTaken(v.value.accessCode)) {
    return { ok: false, error: "That access code is already in use. Click Regenerate." };
  }
  const dupe = await one("SELECT id FROM wb_members WHERE wishlist_id = ? AND email = ?", [list.id, v.value.email]);
  if (dupe) return { ok: false, error: "A member with that email is already on the list." };

  const id = newId();
  await run(
    "INSERT INTO wb_members (id, wishlist_id, name, email, phone, access_code, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'not_sent', ?)",
    [id, list.id, v.value.name, v.value.email, v.value.phone, v.value.accessCode, new Date().toISOString()],
  );

  let message = `${v.value.name} was added.`;
  if (input.sendNow) {
    try {
      await deliverInvite(list, (await getMember(id))!);
      message = `${v.value.name} was added and invited.`;
    } catch (err) {
      console.error(err);
      refresh();
      return { ok: false, error: `${v.value.name} was added, but the invite email failed. Try "Resend invite".` };
    }
  }
  refresh();
  return { ok: true, message };
}

async function requireMember(listId: string, memberId: string): Promise<Member> {
  const member = await getMember(memberId);
  if (!member || member.wishlistId !== listId) throw new Error("Member not found.");
  return member;
}

export async function updateMember(input: MemberInput & { id: string }): Promise<ActionResult> {
  const { list } = await requireOwnerList();
  const member = await requireMember(list.id, input.id);
  const v = validateMember(input);
  if ("error" in v) return { ok: false, error: v.error };
  if (await codeTaken(v.value.accessCode, member.id)) {
    return { ok: false, error: "That access code is already in use. Click Regenerate." };
  }
  const dupe = await one("SELECT id FROM wb_members WHERE wishlist_id = ? AND email = ? AND id <> ?", [
    list.id,
    v.value.email,
    member.id,
  ]);
  if (dupe) return { ok: false, error: "A member with that email is already on the list." };
  await run("UPDATE wb_members SET name = ?, email = ?, phone = ?, access_code = ? WHERE id = ?", [
    v.value.name,
    v.value.email,
    v.value.phone,
    v.value.accessCode,
    member.id,
  ]);
  refresh();
  return { ok: true, message: "Member updated." };
}

export async function removeMember(memberId: string): Promise<ActionResult> {
  const { list } = await requireOwnerList();
  const member = await requireMember(list.id, memberId);
  await batch([
    { sql: "DELETE FROM wb_gifts WHERE member_id = ?", args: [member.id] },
    { sql: "DELETE FROM wb_members WHERE id = ?", args: [member.id] },
  ]);
  refresh();
  return { ok: true, message: `${member.name} was removed.` };
}

export async function regenerateMemberCode(memberId: string): Promise<ActionResult> {
  const { list } = await requireOwnerList();
  const member = await requireMember(list.id, memberId);
  const code = await uniqueCode();
  await run("UPDATE wb_members SET access_code = ? WHERE id = ?", [code, member.id]);
  refresh();
  return { ok: true, message: `New code for ${member.name}: ${code}. Resend the invite so they get it.` };
}

export async function sendInvite(memberId: string): Promise<ActionResult> {
  const { list } = await requireOwnerList();
  const member = await requireMember(list.id, memberId);
  try {
    await deliverInvite(list, member);
  } catch (err) {
    console.error(err);
    return { ok: false, error: "The invite email could not be sent." };
  }
  refresh();
  return { ok: true, message: `Invite sent to ${member.email}.` };
}

export async function sendAllInvites(): Promise<ActionResult> {
  const { list } = await requireOwnerList();
  const pending = (await getMembers(list.id)).filter((m) => m.status !== "joined");
  if (pending.length === 0) return { ok: true, message: "Everyone has already joined." };
  let sent = 0;
  for (const m of pending) {
    try {
      await deliverInvite(list, m);
      sent++;
    } catch (err) {
      console.error(err);
    }
  }
  refresh();
  if (sent < pending.length) {
    return { ok: false, error: `Sent ${sent} of ${pending.length} invites. Some emails failed.` };
  }
  return { ok: true, message: `Sent ${sent} ${sent === 1 ? "invite" : "invites"}.` };
}
