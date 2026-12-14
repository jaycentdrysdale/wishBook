/**
 * Festive accent palette. Each gift category (by position) and each member
 * (by name) gets one, so the page reads like colourful wrapping paper.
 * Class strings are written out in full so Tailwind can see them.
 */
export type Accent = {
  name: string;
  /** solid fill, e.g. icon tile, progress */
  solid: string;
  /** text/icon colour on the solid fill */
  fg: string;
  /** soft tinted background */
  soft: string;
  /** readable text on soft background */
  text: string;
  /** border tint */
  border: string;
  /** top ribbon gradient on cards */
  ribbon: string;
  /** hex for SVG */
  hex: string;
};

export const ACCENTS: Accent[] = [
  {
    name: "cranberry",
    solid: "bg-cranberry-500",
    fg: "text-white",
    soft: "bg-cranberry-50",
    text: "text-cranberry-600",
    border: "border-cranberry-100",
    ribbon: "from-cranberry-500 to-cranberry-400",
    hex: "#e04a4c",
  },
  {
    name: "lagoon",
    solid: "bg-lagoon-500",
    fg: "text-white",
    soft: "bg-lagoon-50",
    text: "text-lagoon-700",
    border: "border-lagoon-100",
    ribbon: "from-lagoon-500 to-[#5fb3e6]",
    hex: "#2f8fcf",
  },
  {
    name: "marigold",
    solid: "bg-marigold-400",
    fg: "text-forest-950",
    soft: "bg-marigold-50",
    text: "text-marigold-700",
    border: "border-marigold-100",
    ribbon: "from-marigold-400 to-marigold-300",
    hex: "#f5b83d",
  },
  {
    name: "plum",
    solid: "bg-plum-500",
    fg: "text-white",
    soft: "bg-plum-50",
    text: "text-plum-700",
    border: "border-plum-100",
    ribbon: "from-plum-500 to-[#ad8be6]",
    hex: "#8a5fd0",
  },
  {
    name: "leaf",
    solid: "bg-leaf-500",
    fg: "text-white",
    soft: "bg-leaf-50",
    text: "text-leaf-700",
    border: "border-leaf-100",
    ribbon: "from-leaf-500 to-[#5cc797]",
    hex: "#27a46f",
  },
];

export function accentAt(index: number): Accent {
  return ACCENTS[((index % ACCENTS.length) + ACCENTS.length) % ACCENTS.length];
}

export function accentFor(key: string): Accent {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ACCENTS[h % ACCENTS.length];
}
