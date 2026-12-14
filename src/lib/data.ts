import "server-only";
import { all, one } from "./db";

export const MAX_CATEGORIES = 5;
export const MAX_GIFTS_PER_CATEGORY = 3;

export type Wishlist = {
  id: string;
  ownerId: string;
  name: string;
  opensOn: string;
  closesOn: string;
};

export type Category = {
  id: string;
  name: string;
  minPrice: number | null;
  maxPrice: number | null;
  active: boolean;
  position: number;
};

export type MemberStatus = "not_sent" | "invited" | "joined";

export type Member = {
  id: string;
  wishlistId: string;
  name: string;
  email: string;
  phone: string;
  accessCode: string;
  status: MemberStatus;
};

export type Gift = {
  id: string;
  memberId: string;
  categoryId: string;
  name: string;
  notes: string;
  url: string;
  price: number | null;
};

type WishlistRow = { id: string; owner_id: string; name: string; opens_on: string; closes_on: string };
type CategoryRow = {
  id: string;
  name: string;
  min_price: number | null;
  max_price: number | null;
  active: number;
  position: number;
};
type MemberRow = {
  id: string;
  wishlist_id: string;
  name: string;
  email: string;
  phone: string;
  access_code: string;
  status: MemberStatus;
};
type GiftRow = {
  id: string;
  member_id: string;
  category_id: string;
  name: string;
  notes: string;
  url: string;
  price: number | null;
};

const toWishlist = (r: WishlistRow): Wishlist => ({
  id: r.id,
  ownerId: r.owner_id,
  name: r.name,
  opensOn: r.opens_on,
  closesOn: r.closes_on,
});

const toCategory = (r: CategoryRow): Category => ({
  id: r.id,
  name: r.name,
  minPrice: r.min_price === null ? null : Number(r.min_price),
  maxPrice: r.max_price === null ? null : Number(r.max_price),
  active: Number(r.active) === 1,
  position: Number(r.position),
});

const toMember = (r: MemberRow): Member => ({
  id: r.id,
  wishlistId: r.wishlist_id,
  name: r.name,
  email: r.email,
  phone: r.phone,
  accessCode: r.access_code,
  status: r.status,
});

const toGift = (r: GiftRow): Gift => ({
  id: r.id,
  memberId: r.member_id,
  categoryId: r.category_id,
  name: r.name,
  notes: r.notes,
  url: r.url,
  price: r.price === null ? null : Number(r.price),
});

export async function getWishlistByOwner(ownerId: string): Promise<Wishlist | null> {
  const r = await one<WishlistRow>("SELECT * FROM wb_wishlists WHERE owner_id = ?", [ownerId]);
  return r ? toWishlist(r) : null;
}

export async function getWishlist(id: string): Promise<Wishlist | null> {
  const r = await one<WishlistRow>("SELECT * FROM wb_wishlists WHERE id = ?", [id]);
  return r ? toWishlist(r) : null;
}

export async function getCategories(wishlistId: string, activeOnly = false): Promise<Category[]> {
  const rows = await all<CategoryRow>(
    `SELECT * FROM wb_categories WHERE wishlist_id = ? ${activeOnly ? "AND active = 1" : ""} ORDER BY position, id`,
    [wishlistId],
  );
  return rows.map(toCategory);
}

export async function getMembers(wishlistId: string): Promise<Member[]> {
  const rows = await all<MemberRow>(
    "SELECT * FROM wb_members WHERE wishlist_id = ? ORDER BY created_at, id",
    [wishlistId],
  );
  return rows.map(toMember);
}

export async function getMember(id: string): Promise<Member | null> {
  const r = await one<MemberRow>("SELECT * FROM wb_members WHERE id = ?", [id]);
  return r ? toMember(r) : null;
}

export async function getMemberByCode(code: string): Promise<Member | null> {
  const r = await one<MemberRow>("SELECT * FROM wb_members WHERE access_code = ?", [code]);
  return r ? toMember(r) : null;
}

export async function getGiftsForMember(memberId: string): Promise<Gift[]> {
  const rows = await all<GiftRow>(
    "SELECT * FROM wb_gifts WHERE member_id = ? ORDER BY created_at, id",
    [memberId],
  );
  return rows.map(toGift);
}

export async function getGiftsForWishlist(wishlistId: string): Promise<Gift[]> {
  const rows = await all<GiftRow>(
    `SELECT g.* FROM wb_gifts g JOIN wb_members m ON m.id = g.member_id
     WHERE m.wishlist_id = ? ORDER BY g.created_at, g.id`,
    [wishlistId],
  );
  return rows.map(toGift);
}

export async function giftCountsByCategory(wishlistId: string): Promise<Record<string, number>> {
  const rows = await all<{ category_id: string; n: number }>(
    `SELECT g.category_id, COUNT(*) AS n FROM wb_gifts g JOIN wb_members m ON m.id = g.member_id
     WHERE m.wishlist_id = ? GROUP BY g.category_id`,
    [wishlistId],
  );
  return Object.fromEntries(rows.map((r) => [r.category_id, Number(r.n)]));
}
