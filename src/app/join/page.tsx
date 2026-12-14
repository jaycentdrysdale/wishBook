import { io } from "next/cache";
import { redirect } from "next/navigation";
import { getMemberSession } from "@/lib/session";
import { JoinCard } from "./join-card";

// Every page here is personal to the signed-in visitor, so it renders per request.
export const instant = false;

export default async function JoinPage({ searchParams }: PageProps<"/join">) {
  await io();
  const params = await searchParams;
  const code = typeof params.code === "string" ? params.code : undefined;
  if (!code && (await getMemberSession())) redirect("/my-list");
  return <JoinCard initialCode={code} />;
}
