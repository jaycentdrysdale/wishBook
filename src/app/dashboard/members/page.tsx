import { io } from "next/cache";
import { redirect } from "next/navigation";
import { getOwnerSession } from "@/lib/session";
import { getGiftsForWishlist, getMembers, getWishlistByOwner } from "@/lib/data";
import { MembersManager } from "./members-manager";

// Every page here is personal to the signed-in visitor, so it renders per request.
export const instant = false;

export default async function MembersPage() {
  await io();
  const session = await getOwnerSession();
  if (!session) redirect("/");
  const list = await getWishlistByOwner(session.ownerId);
  if (!list) redirect("/dashboard");

  const [members, gifts] = await Promise.all([getMembers(list.id), getGiftsForWishlist(list.id)]);
  const giftCounts: Record<string, number> = {};
  for (const g of gifts) giftCounts[g.memberId] = (giftCounts[g.memberId] ?? 0) + 1;

  return (
    <MembersManager
      listId={list.id}
      members={members.map((m) => ({ ...m, giftCount: giftCounts[m.id] ?? 0 }))}
    />
  );
}
