import { io } from "next/cache";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { getOwnerSession } from "@/lib/session";
import { Logo } from "@/components/logo";
import { signOut } from "../actions/auth";
import { OwnerNav } from "./owner-nav";
import { Confetti } from "@/components/decor";

// Every page here is personal to the signed-in visitor, so it renders per request.
export const instant = false;

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  await io();
  const session = await getOwnerSession();
  if (!session) redirect("/");

  return (
    <div className="min-h-dvh md:flex">
      {/* Sidebar (tablet/desktop) */}
      <aside className="glow-panel relative hidden w-64 shrink-0 flex-col overflow-hidden p-5 text-white md:sticky md:top-0 md:flex md:h-dvh print:!hidden">
        <Confetti opacity={0.35} />
        <div className="relative px-0.5">
          <Logo tone="light" />
        </div>
        <OwnerNav className="relative mt-10 flex flex-col gap-1.5" />
        <div className="relative mt-auto rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
          <p className="text-[11px] font-medium tracking-wider text-white/60 uppercase">Signed in as</p>
          <p className="mt-1 truncate text-sm font-medium" title={session.email}>{session.email}</p>
          <form action={signOut}>
            <button className="mt-3 inline-flex items-center gap-2 text-sm text-white/85 hover:text-white">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Top bar (phone) */}
      <header className="glow-panel relative overflow-hidden rounded-b-[24px] px-4 print:hidden pt-[max(env(safe-area-inset-top),12px)] pb-3 text-white md:hidden">
        <Confetti opacity={0.35} />
        <div className="relative flex items-center justify-between">
          <Logo tone="light" />
          <form action={signOut}>
            <button className="inline-flex items-center gap-1.5 text-sm text-white/85" aria-label="Sign out">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </form>
        </div>
        <OwnerNav className="relative -mx-1 mt-3 flex gap-1 overflow-x-auto px-1" />
      </header>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 md:px-10 md:py-9 print:p-0">{children}</main>
    </div>
  );
}
