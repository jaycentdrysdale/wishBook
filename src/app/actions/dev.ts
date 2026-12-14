"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { batch, one, run } from "@/lib/db";
import { newId } from "@/lib/codes";
import { addDaysISO, todayISO } from "@/lib/dates";
import { devToolsEnabled } from "@/lib/dev";
import { startMemberSession, startOwnerSession } from "@/lib/session";

const DEMO_EMAIL = "owner@example.com";

function guard() {
  if (!devToolsEnabled()) throw new Error("Dev tools are disabled.");
}

/** Creates (or resets) a demo wish list that matches the mockups. */
export async function loadDemoData() {
  guard();
  const now = new Date().toISOString();
  const today = todayISO();

  // Remove any previous demo account and everything in it.
  const old = await one<{ id: string }>("SELECT id FROM wb_owners WHERE email = ?", [DEMO_EMAIL]);
  const demoCodes = ["K7Q2M", "R4T8X", "B9N3P", "H2W6C"];
  const stmts: { sql: string; args: (string | number | null)[] }[] = [];
  if (old) {
    const list = await one<{ id: string }>("SELECT id FROM wb_wishlists WHERE owner_id = ?", [old.id]);
    if (list) {
      stmts.push(
        { sql: "DELETE FROM wb_gifts WHERE member_id IN (SELECT id FROM wb_members WHERE wishlist_id = ?)", args: [list.id] },
        { sql: "DELETE FROM wb_members WHERE wishlist_id = ?", args: [list.id] },
        { sql: "DELETE FROM wb_categories WHERE wishlist_id = ?", args: [list.id] },
        { sql: "DELETE FROM wb_wishlists WHERE id = ?", args: [list.id] },
      );
    }
    stmts.push({ sql: "DELETE FROM wb_owners WHERE id = ?", args: [old.id] });
  }
  for (const code of demoCodes) {
    stmts.push(
      { sql: "DELETE FROM wb_gifts WHERE member_id IN (SELECT id FROM wb_members WHERE access_code = ?)", args: [code] },
      { sql: "DELETE FROM wb_members WHERE access_code = ?", args: [code] },
    );
  }

  const ownerId = newId();
  const listId = newId();
  stmts.push(
    { sql: "INSERT INTO wb_owners (id, email, created_at) VALUES (?, ?, ?)", args: [ownerId, DEMO_EMAIL, now] },
    {
      sql: "INSERT INTO wb_wishlists (id, owner_id, name, opens_on, closes_on, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      args: [listId, ownerId, "Maple Street Gift Exchange", addDaysISO(today, -11), addDaysISO(today, 8), now],
    },
  );

  const cats = [
    { id: newId(), name: "Stocking Stuffers", min: 5, max: 25, active: 1 },
    { id: newId(), name: "Everyday Gifts", min: 25, max: 75, active: 1 },
    { id: newId(), name: "Big Wish", min: 75, max: 200, active: 1 },
    { id: newId(), name: "Experiences", min: 50, max: 150, active: 0 },
  ];
  cats.forEach((c, i) =>
    stmts.push({
      sql: "INSERT INTO wb_categories (id, wishlist_id, name, min_price, max_price, active, position) VALUES (?, ?, ?, ?, ?, ?, ?)",
      args: [c.id, listId, c.name, c.min, c.max, c.active, i],
    }),
  );

  const members = [
    { id: newId(), name: "Maya Chen", email: "maya@example.com", phone: "(555) 201-4432", code: "K7Q2M", status: "joined" },
    { id: newId(), name: "Eli Brooks", email: "eli@example.com", phone: "(555) 201-9910", code: "R4T8X", status: "invited" },
    { id: newId(), name: "Rose Alvarez", email: "rose@example.com", phone: "(555) 388-1204", code: "B9N3P", status: "joined" },
    { id: newId(), name: "Theo Park", email: "theo@example.com", phone: "(555) 716-0057", code: "H2W6C", status: "not_sent" },
  ];
  members.forEach((m, i) =>
    stmts.push({
      sql: "INSERT INTO wb_members (id, wishlist_id, name, email, phone, access_code, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      args: [m.id, listId, m.name, m.email, m.phone, m.code, m.status, new Date(Date.now() + i).toISOString()],
    }),
  );

  const gifts = [
    { m: 0, c: 0, name: "Fuzzy winter socks", notes: "Size M, any color but yellow", url: "", price: 14 },
    { m: 0, c: 0, name: "A5 dot-grid sketchbook", notes: "", url: "https://example.com/sketchbook", price: 18 },
    { m: 0, c: 0, name: "Lip balm set", notes: "", url: "", price: null },
    { m: 0, c: 1, name: "Cascadia board game", notes: "The base game is fine", url: "https://example.com/cascadia", price: 40 },
    { m: 2, c: 1, name: "Pour-over coffee kit", notes: "", url: "", price: 45 },
    { m: 2, c: 2, name: "Noise-cancelling headphones", notes: "Over-ear, black", url: "", price: 179 },
  ];
  gifts.forEach((g, i) =>
    stmts.push({
      sql: "INSERT INTO wb_gifts (id, member_id, category_id, name, notes, url, price, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      args: [newId(), members[g.m].id, cats[g.c].id, g.name, g.notes, g.url, g.price, new Date(Date.now() + i).toISOString()],
    }),
  );

  await batch(stmts);
  refresh();
}

export async function devSignInOwner(email: string) {
  guard();
  const owner = await one<{ id: string }>("SELECT id FROM wb_owners WHERE email = ?", [email]);
  if (!owner) throw new Error("No such owner.");
  await startOwnerSession(owner.id);
  redirect("/dashboard");
}

export async function devSignInMember(memberId: string) {
  guard();
  const m = await one<{ id: string; access_code: string; status: string }>(
    "SELECT id, access_code, status FROM wb_members WHERE id = ?",
    [memberId],
  );
  if (!m) throw new Error("No such member.");
  if (m.status !== "joined") await run("UPDATE wb_members SET status = 'joined' WHERE id = ?", [m.id]);
  await startMemberSession(m.id, m.access_code);
  redirect("/my-list");
}

export async function clearOutbox() {
  guard();
  await run("DELETE FROM wb_outbox");
  refresh();
}
