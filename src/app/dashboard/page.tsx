import { io } from "next/cache";
import { redirect } from "next/navigation";
import { getOwnerSession } from "@/lib/session";
import {
  getCategories,
  getGiftsForWishlist,
  getMembers,
  getWishlistByOwner,
  giftCountsByCategory,
} from "@/lib/data";
import { listWindow, todayISO, addDaysISO } from "@/lib/dates";
import { run } from "@/lib/db";
import { newId } from "@/lib/codes";
import { WishlistEditor } from "./wishlist-editor";

// Every page here is personal to the signed-in visitor, so it renders per request.
export const instant = false;

export default async function WishlistPage() {
  await io();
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

  const [categories, counts, members, gifts] = await Promise.all([
    getCategories(list.id),
    giftCountsByCategory(list.id),
    getMembers(list.id),
    getGiftsForWishlist(list.id),
  ]);

  return (
    <WishlistEditor
      key={list.id}
      list={list}
      ownerEmail={session.email}
      categories={categories.map((c) => ({ ...c, giftCount: counts[c.id] ?? 0 }))}
      stats={{ members: members.length, items: gifts.length }}
      window={listWindow(list.opensOn, list.closesOn)}
    />
  );
}
