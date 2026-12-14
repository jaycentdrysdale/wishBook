/** Dates are stored as plain YYYY-MM-DD strings and compared in the app's time zone. */

export function appTimeZone(): string {
  return process.env.APP_TIME_ZONE || Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function todayISO(timeZone = appTimeZone()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(fromISO: string, toISO: string): number {
  const a = Date.parse(`${fromISO}T00:00:00Z`);
  const b = Date.parse(`${toISO}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function isISODate(v: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
}

/** "Dec 20" */
export function shortDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** "Dec 20, 2026" */
export function longDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export type ListPhase = "upcoming" | "open" | "closed";

export type ListWindow = {
  phase: ListPhase;
  today: string;
  /** Days until the list closes (open) or opens (upcoming). */
  days: number;
};

export function listWindow(opensOn: string, closesOn: string, today = todayISO()): ListWindow {
  if (today < opensOn) return { phase: "upcoming", today, days: daysBetween(today, opensOn) };
  if (today > closesOn) return { phase: "closed", today, days: 0 };
  return { phase: "open", today, days: daysBetween(today, closesOn) };
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
