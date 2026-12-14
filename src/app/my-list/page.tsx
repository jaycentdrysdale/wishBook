import { io } from "next/cache";
import { redirect } from "next/navigation";
import { getMemberSession } from "@/lib/session";
import { getCategories, getGiftsForMember, getMember, getWishlist } from "@/lib/data";
import { listWindow } from "@/lib/dates";
import { MemberBoard } from "./member-board";

// Every page here is personal to the signed-in visitor, so it renders per request.
export const instant = false;

export default async function MyListPage() {
  await io();
  const session = await getMemberSession();
  if (!session) redirect("/join");
  const member = await getMember(session.memberId);
  if (!member) redirect("/join");
  const list = await getWishlist(member.wishlistId);
  if (!list) redirect("/join");

  const [categories, gifts] = await Promise.all([getCategories(list.id, true), getGiftsForMember(member.id)]);
  const activeIds = new Set(categories.map((c) => c.id));

  return (
    <MemberBoard
      member={{ name: member.name }}
      list={{ name: list.name, opensOn: list.opensOn, closesOn: list.closesOn }}
      window={listWindow(list.opensOn, list.closesOn)}
      categories={categories}
      gifts={gifts.filter((g) => activeIds.has(g.categoryId))}
    />
  );
}
