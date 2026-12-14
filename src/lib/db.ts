import "server-only";
import { createClient, type Client, type InValue } from "@libsql/client";

/**
 * Database access.
 *
 * Locally this is a SQLite file (wishbook.db in the project root).
 * In production on Vercel, point DATABASE_URL at a hosted libSQL database
 * (for example Turso: libsql://<db>.turso.io) and set DATABASE_AUTH_TOKEN.
 */

const SCHEMA = `
CREATE TABLE IF NOT EXISTS owners (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS login_codes (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS login_codes_email ON login_codes(email);

CREATE TABLE IF NOT EXISTS wishlists (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  opens_on TEXT NOT NULL,
  closes_on TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  wishlist_id TEXT NOT NULL,
  name TEXT NOT NULL,
  min_price REAL,
  max_price REAL,
  active INTEGER NOT NULL DEFAULT 1,
  position INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS categories_wishlist ON categories(wishlist_id);

CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  wishlist_id TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  access_code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'not_sent',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS members_wishlist ON members(wishlist_id);

CREATE TABLE IF NOT EXISTS gifts (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  category_id TEXT NOT NULL,
  name TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  price REAL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS gifts_member ON gifts(member_id);
CREATE INDEX IF NOT EXISTS gifts_category ON gifts(category_id);

CREATE TABLE IF NOT EXISTS outbox (
  id TEXT PRIMARY KEY,
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  text_body TEXT NOT NULL,
  html_body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
`;

const globalForDb = globalThis as unknown as {
  wishbookDb?: Client;
  wishbookSchema?: Promise<void>;
};

function client(): Client {
  if (!globalForDb.wishbookDb) {
    // DATABASE_URL / DATABASE_AUTH_TOKEN, or the TURSO_* names that the
    // Vercel Marketplace Turso integration sets automatically.
    const url = process.env.DATABASE_URL || process.env.TURSO_DATABASE_URL;
    const authToken = process.env.DATABASE_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN;
    if (!url && process.env.VERCEL) {
      throw new Error(
        "DATABASE_URL is not set. On Vercel the local SQLite file can't be used: add a hosted libSQL database (e.g. Turso) and set DATABASE_URL and DATABASE_AUTH_TOKEN.",
      );
    }
    globalForDb.wishbookDb = createClient({
      url: url || "file:wishbook.db",
      authToken: authToken || undefined,
    });
  }
  return globalForDb.wishbookDb;
}

async function ready(): Promise<Client> {
  const c = client();
  if (!globalForDb.wishbookSchema) {
    globalForDb.wishbookSchema = c.executeMultiple(SCHEMA).catch((err) => {
      globalForDb.wishbookSchema = undefined;
      throw err;
    });
  }
  await globalForDb.wishbookSchema;
  return c;
}

export type Row = Record<string, unknown>;

export async function all<T = Row>(sql: string, args: InValue[] = []): Promise<T[]> {
  const db = await ready();
  const rs = await db.execute({ sql, args });
  return rs.rows.map((r) => ({ ...r }) as T);
}

export async function one<T = Row>(sql: string, args: InValue[] = []): Promise<T | null> {
  const rows = await all<T>(sql, args);
  return rows[0] ?? null;
}

export async function run(sql: string, args: InValue[] = []): Promise<number> {
  const db = await ready();
  const rs = await db.execute({ sql, args });
  return rs.rowsAffected;
}

/** Run several statements in one transaction. */
export async function batch(stmts: { sql: string; args?: InValue[] }[]): Promise<void> {
  if (stmts.length === 0) return;
  const db = await ready();
  await db.batch(
    stmts.map((s) => ({ sql: s.sql, args: s.args ?? [] })),
    "write",
  );
}
