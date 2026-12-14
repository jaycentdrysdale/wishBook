import { io } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { getMember, getWishlist } from "@/lib/data";
import { getMemberSession } from "@/lib/session";
import { JoinCard } from "../join-card";

// Every page here is personal to the signed-in visitor, so it renders per request.
export const instant = false;

export default async function JoinListPage({ params, searchParams }: PageProps<"/join/[listId]">) {
  await io();
  const { listId } = await params;
  const query = await searchParams;
  const code = typeof query.code === "string" ? query.code : undefined;

  const list = await getWishlist(listId);
  if (!list) notFound();

  if (!code) {
    const session = await getMemberSession();
    if (session) {
      const member = await getMember(session.memberId);
      if (member?.wishlistId === list.id) redirect("/my-list");
    }
  }

  return <JoinCard listId={list.id} listName={list.name} initialCode={code} />;
}
