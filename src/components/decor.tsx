/** Decorative, non-interactive art. Hidden from screen readers and from print. */

const PIECES: { x: number; y: number; r: number; c: string; s: "rect" | "dot" | "squiggle"; w?: number }[] = [
  { x: 6, y: 12, r: 20, c: "#f5b83d", s: "rect" },
  { x: 18, y: 70, r: -30, c: "#e04a4c", s: "rect" },
  { x: 30, y: 30, r: 0, c: "#8fd3b0", s: "dot" },
  { x: 44, y: 86, r: 15, c: "#f9cd6b", s: "squiggle" },
  { x: 58, y: 18, r: -15, c: "#ee6a67", s: "dot" },
  { x: 70, y: 60, r: 40, c: "#7fc0ea", s: "rect" },
  { x: 82, y: 28, r: -40, c: "#f5b83d", s: "squiggle" },
  { x: 90, y: 80, r: 10, c: "#b9a0ea", s: "rect" },
  { x: 94, y: 8, r: 0, c: "#ffffff", s: "dot" },
  { x: 10, y: 44, r: 0, c: "#ffffff", s: "dot" },
  { x: 64, y: 92, r: -20, c: "#e04a4c", s: "rect" },
  { x: 36, y: 6, r: 30, c: "#7fc0ea", s: "squiggle" },
];

export function Confetti({ className = "", opacity = 0.9 }: { className?: string; opacity?: number }) {
  return (
    <svg
      aria-hidden
      className={`pointer-events-none absolute inset-0 h-full w-full print:hidden ${className}`}
      preserveAspectRatio="none"
      style={{ opacity }}
    >
      {PIECES.map((p, i) => (
        <g key={i} transform={`translate(0 0)`}>
          {p.s === "rect" && (
            <rect
              x={`${p.x}%`}
              y={`${p.y}%`}
              width="9"
              height="16"
              rx="2"
              fill={p.c}
              style={{ transformBox: "fill-box", transformOrigin: "center", transform: `rotate(${p.r}deg)` }}
            />
          )}
          {p.s === "dot" && <circle cx={`${p.x}%`} cy={`${p.y}%`} r="4" fill={p.c} />}
          {p.s === "squiggle" && (
            <svg x={`${p.x}%`} y={`${p.y}%`} width="26" height="14" overflow="visible">
              <path
                d="M1 7 q 4 -7 8 0 t 8 0 t 8 0"
                fill="none"
                stroke={p.c}
                strokeWidth="3"
                strokeLinecap="round"
                transform={`rotate(${p.r} 13 7)`}
              />
            </svg>
          )}
        </g>
      ))}
    </svg>
  );
}

/** A friendly wrapped present with a big bow. */
export function GiftArt({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 160 160" className={`print:hidden ${className}`}>
      <ellipse cx="80" cy="148" rx="52" ry="7" fill="rgba(0,0,0,0.18)" />
      {/* box */}
      <rect x="26" y="70" width="108" height="74" rx="12" fill="#e04a4c" />
      <rect x="26" y="70" width="108" height="18" rx="8" fill="#c4343a" opacity="0.55" />
      {/* lid */}
      <rect x="18" y="52" width="124" height="28" rx="10" fill="#ee6a67" />
      {/* polka dots */}
      <circle cx="48" cy="108" r="5" fill="#fff" opacity="0.35" />
      <circle cx="112" cy="124" r="5" fill="#fff" opacity="0.35" />
      <circle cx="116" cy="98" r="3.5" fill="#fff" opacity="0.35" />
      <circle cx="44" cy="132" r="3.5" fill="#fff" opacity="0.35" />
      {/* ribbon */}
      <rect x="70" y="52" width="20" height="92" fill="#f5b83d" />
      <rect x="70" y="52" width="20" height="92" fill="url(#ribbonShade)" />
      {/* bow */}
      <path d="M80 52 C 58 18, 30 34, 48 50 C 56 57, 70 55, 80 52 Z" fill="#f9cd6b" stroke="#e0a22b" strokeWidth="2.5" />
      <path d="M80 52 C 102 18, 130 34, 112 50 C 104 57, 90 55, 80 52 Z" fill="#f9cd6b" stroke="#e0a22b" strokeWidth="2.5" />
      <path d="M80 52 L 66 74 L 72 76 Z" fill="#e0a22b" />
      <path d="M80 52 L 94 74 L 88 76 Z" fill="#e0a22b" />
      <circle cx="80" cy="51" r="8" fill="#f5b83d" stroke="#e0a22b" strokeWidth="2.5" />
      <defs>
        <linearGradient id="ribbonShade" x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.08" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.15" />
          <stop offset="1" stopColor="#000" stopOpacity="0.08" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** Little sparkle star used as an accent next to headings. */
export function Sparkle({ className = "", color = "#f5b83d" }: { className?: string; color?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`inline-block print:hidden ${className}`}>
      <path d="M12 1 C 13 8, 16 11, 23 12 C 16 13, 13 16, 12 23 C 11 16, 8 13, 1 12 C 8 11, 11 8, 12 1 Z" fill={color} />
    </svg>
  );
}
