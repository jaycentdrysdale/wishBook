"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { one, run } from "@/lib/db";
import { isValidAccessCode, newId, normalizeAccessCode } from "@/lib/codes";
import { listWindow } from "@/lib/dates";
import { cleanUrl, parsePrice } from "@/lib/format";
import {
  MAX_GIFTS_PER_CATEGORY,
  getMember,
  getMemberByCode,
  getWishlist,
  type Member,
  type Wishlist,
} from "@/lib/data";
import { getMemberSession, startMemberSession } from "@/lib/session";

export type GiftResult = { ok: true } | { ok: false; error: string };

export async function enterAccessCode(input: {
  code: string;
  listId?: string;
}): Promise<{ ok: false; error: string } | undefined> {
  const code = normalizeAccessCode(input.code || "");
  if (!isValidAccessCode(code)) {
    return { ok: false, error: "Enter the 5-character code from your invite email." };
  }
  const member = await getMemberByCode(code);
  if (!member || (input.listId && member.wishlistId !== input.listId)) {
    return { ok: false, error: "That code doesn't match an invite. Check your email and try again." };
  }
  if (member.status !== "joined") {
    await run("UPDATE wb_members SET status = 'joined' WHERE id = ?", [member.id]);
  }
  await startMemberSession(member.id, member.accessCode);
  redirect("/my-list");
}

async function requireOpenList(): Promise<{ member: Member; list: Wishlist }> {
  const session = await getMemberSession();
  if (!session) redirect("/join");
  const member = (await getMember(session.memberId))!;
  const list = (await getWishlist(member.wishlistId))!;
  return { member, list };
}

function checkWindow(list: Wishlist): string | null {
  const w = listWindow(list.opensOn, list.closesOn);
  if (w.phase === "upcoming") return "The wish list isn't open yet.";
  if (w.phase === "closed") return "The wish list is closed, so gifts can't be changed.";
  return null;
}

type GiftInput = { name: string; notes: string; url: string; price: string };

function validateGift(input: GiftInput):
  | { error: string }
  | { value: { name: string; notes: string; url: string; price: number | null } } {
  const name = (input.name || "").trim();
  const notes = (input.notes || "").trim();
  if (!name) return { error: "Give the gift a name." };
  if (name.length > 120) return { error: "Keep the gift name under 120 characters." };
  if (notes.length > 300) return { error: "Keep notes under 300 characters." };
  const url = cleanUrl(input.url || "");
  if (url === null) return { error: "That link doesn't look like a web address." };
  const price = parsePrice(input.price);
  if (price === null) return { error: "Enter the price as a number, like 28 or 28.50." };
  return { value: { name, notes, url, price: price ?? null } };
}

export async function addGift(input: GiftInput & { categoryId: string }): Promise<GiftResult> {
  const { member, list } = await requireOpenList();
  const closed = checkWindow(list);
  if (closed) return { ok: false, error: closed };

  const category = await one<{ id: string }>(
    "SELECT id FROM wb_categories WHERE id = ? AND wishlist_id = ? AND active = 1",
    [input.categoryId, list.id],
  );
  if (!category) return { ok: false, error: "That category isn't available anymore." };

  const count = await one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM wb_gifts WHERE member_id = ? AND category_id = ?",
    [member.id, category.id],
  );
  if (Number(count?.n ?? 0) >= MAX_GIFTS_PER_CATEGORY) {
    return { ok: false, error: `You can add up to ${MAX_GIFTS_PER_CATEGORY} gifts per category.` };
  }

  const v = validateGift(input);
  if ("error" in v) return { ok: false, error: v.error };
  await run(
    "INSERT INTO wb_gifts (id, member_id, category_id, name, notes, url, price, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [newId(), member.id, category.id, v.value.name, v.value.notes, v.value.url, v.value.price, new Date().toISOString()],
  );
  refresh();
  return { ok: true };
}

export async function updateGift(input: GiftInput & { id: string }): Promise<GiftResult> {
  const { member, list } = await requireOpenList();
  const closed = checkWindow(list);
  if (closed) return { ok: false, error: closed };
  const v = validateGift(input);
  if ("error" in v) return { ok: false, error: v.error };
  const changed = await run(
    "UPDATE wb_gifts SET name = ?, notes = ?, url = ?, price = ? WHERE id = ? AND member_id = ?",
    [v.value.name, v.value.notes, v.value.url, v.value.price, input.id, member.id],
  );
  if (!changed) return { ok: false, error: "That gift couldn't be found." };
  refresh();
  return { ok: true };
}

export async function deleteGift(id: string): Promise<GiftResult> {
  const { member, list } = await requireOpenList();
  const closed = checkWindow(list);
  if (closed) return { ok: false, error: closed };
  await run("DELETE FROM wb_gifts WHERE id = ? AND member_id = ?", [id, member.id]);
  refresh();
  return { ok: true };
}
