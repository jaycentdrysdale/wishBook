export function money(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "";
  const whole = Math.round(n * 100) % 100 === 0;
  return `$${n.toLocaleString("en-US", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function priceRange(min: number | null, max: number | null): string {
  if (min !== null && max !== null) return `${money(min)} – ${money(max)}`;
  if (min !== null) return `${money(min)}+`;
  if (max !== null) return `Up to ${money(max)}`;
  return "Any price";
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export function possessive(name: string): string {
  return name.endsWith("s") ? `${name}'` : `${name}'s`;
}

export function isEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

/** Accepts "example.com/x" or a full http(s) URL. Returns "" for blank, null for invalid. */
export function cleanUrl(input: string): string | null {
  const v = input.trim();
  if (!v) return "";
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname.includes(".") && u.hostname !== "localhost") return null;
    return u.toString();
  } catch {
    return null;
  }
}

/** Parses an optional price. Returns undefined for blank, null for invalid. */
export function parsePrice(input: string | null | undefined): number | undefined | null {
  const v = (input ?? "").toString().replace(/[$,\s]/g, "");
  if (!v) return undefined;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 1_000_000) return null;
  return Math.round(n * 100) / 100;
}
