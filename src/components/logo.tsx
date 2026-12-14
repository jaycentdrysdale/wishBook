import { Gift } from "lucide-react";

export function Logo({
  tone = "dark",
  size = "md",
}: {
  tone?: "dark" | "light" | "solid";
  size?: "md" | "lg";
}) {
  const box = size === "lg" ? "h-10 w-10" : "h-9 w-9";
  const text = tone === "solid" ? "text-forest-900" : "text-white";
  return (
    <span className="group inline-flex items-center gap-2.5">
      <span
        className={`relative inline-flex ${box} -rotate-6 items-center justify-center rounded-xl bg-cranberry-500 text-white shadow-[0_3px_0_#9f2329] transition group-hover:rotate-0`}
      >
        <Gift className="h-5 w-5" strokeWidth={2.25} />
        <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-marigold-400 ring-2 ring-white/80" />
      </span>
      <span className={`font-display text-[22px] font-bold tracking-tight ${text}`} style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
        Wishbook
      </span>
    </span>
  );
}
