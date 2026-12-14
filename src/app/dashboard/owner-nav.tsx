"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, ListChecks, Users } from "lucide-react";

const items = [
  { href: "/dashboard", label: "Wish list", icon: ListChecks },
  { href: "/dashboard/members", label: "Members", icon: Users },
  { href: "/dashboard/selections", label: "Selections", icon: ClipboardList },
] as const;

export function OwnerNav({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav className={className}>
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition ${
              active
                ? "bg-paper text-forest-900 shadow-[0_3px_0_rgba(0,0,0,0.25)]"
                : "text-white/85 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon className={`h-[18px] w-[18px] ${active ? "text-cranberry-500" : ""}`} /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
