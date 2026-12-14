import "server-only";
import { createClient, type Client, type InValue } from "@libsql/client";
import sql from "mssql";

/**
 * Database access.
 *
 * - AZURE_SQL_CONNECTION_STRING set -> Azure SQL Database / SQL Server (production on Vercel).
 *   Paste the ADO.NET connection string from the Azure portal.
 * - otherwise -> local SQLite file wishbook.db (development), or DATABASE_URL for a libSQL database.
 *
 * All tables are prefixed wb_ so they can share an existing database. The app's SQL uses
 * "?" placeholders and portable SQL; for SQL Server it is rewritten automatically (see toTsql).
 * Tables are created on first use if they don't exist.
 */

const SCHEMA = `
CREATE TABLE IF NOT EXISTS wb_owners (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wb_login_codes (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS wb_login_codes_email ON wb_login_codes(email);

CREATE TABLE IF NOT EXISTS wb_wishlists (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  opens_on TEXT NOT NULL,
  closes_on TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wb_categories (
  id TEXT PRIMARY KEY,
  wishlist_id TEXT NOT NULL,
  name TEXT NOT NULL,
  min_price REAL,
  max_price REAL,
  active INTEGER NOT NULL DEFAULT 1,
  position INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS wb_categories_wishlist ON wb_categories(wishlist_id);

CREATE TABLE IF NOT EXISTS wb_members (
  id TEXT PRIMARY KEY,
  wishlist_id TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  access_code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'not_sent',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS wb_members_wishlist ON wb_members(wishlist_id);

CREATE TABLE IF NOT EXISTS wb_gifts (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  category_id TEXT NOT NULL,
  name TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  price REAL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS wb_gifts_member ON wb_gifts(member_id);
CREATE INDEX IF NOT EXISTS wb_gifts_category ON wb_gifts(category_id);

CREATE TABLE IF NOT EXISTS wb_outbox (
  id TEXT PRIMARY KEY,
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  text_body TEXT NOT NULL,
  html_body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
`;

// The same tables for Azure SQL / SQL Server (T-SQL has no CREATE TABLE IF NOT EXISTS,
// and TEXT columns can't be compared or indexed, so they are NVARCHAR here).
// Also saved as docs/azure-sql-schema.sql, so you can create the tables by hand if you prefer.
const MSSQL_SCHEMA = `
IF OBJECT_ID(N'dbo.wb_owners', N'U') IS NULL
CREATE TABLE dbo.wb_owners (
  id NVARCHAR(64) NOT NULL PRIMARY KEY,
  email NVARCHAR(320) NOT NULL UNIQUE,
  created_at NVARCHAR(40) NOT NULL
);

IF OBJECT_ID(N'dbo.wb_login_codes', N'U') IS NULL
CREATE TABLE dbo.wb_login_codes (
  id NVARCHAR(64) NOT NULL PRIMARY KEY,
  email NVARCHAR(320) NOT NULL,
  code_hash NVARCHAR(128) NOT NULL,
  expires_at BIGINT NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  used INT NOT NULL DEFAULT 0,
  created_at BIGINT NOT NULL
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'wb_login_codes_email')
CREATE INDEX wb_login_codes_email ON dbo.wb_login_codes(email);

IF OBJECT_ID(N'dbo.wb_wishlists', N'U') IS NULL
CREATE TABLE dbo.wb_wishlists (
  id NVARCHAR(64) NOT NULL PRIMARY KEY,
  owner_id NVARCHAR(64) NOT NULL UNIQUE,
  name NVARCHAR(400) NOT NULL,
  opens_on NVARCHAR(10) NOT NULL,
  closes_on NVARCHAR(10) NOT NULL,
  created_at NVARCHAR(40) NOT NULL
);

IF OBJECT_ID(N'dbo.wb_categories', N'U') IS NULL
CREATE TABLE dbo.wb_categories (
  id NVARCHAR(64) NOT NULL PRIMARY KEY,
  wishlist_id NVARCHAR(64) NOT NULL,
  name NVARCHAR(400) NOT NULL,
  min_price FLOAT NULL,
  max_price FLOAT NULL,
  active INT NOT NULL DEFAULT 1,
  position INT NOT NULL DEFAULT 0
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'wb_categories_wishlist')
CREATE INDEX wb_categories_wishlist ON dbo.wb_categories(wishlist_id);

IF OBJECT_ID(N'dbo.wb_members', N'U') IS NULL
CREATE TABLE dbo.wb_members (
  id NVARCHAR(64) NOT NULL PRIMARY KEY,
  wishlist_id NVARCHAR(64) NOT NULL,
  name NVARCHAR(400) NOT NULL,
  email NVARCHAR(320) NOT NULL,
  phone NVARCHAR(64) NOT NULL DEFAULT '',
  access_code NVARCHAR(16) NOT NULL UNIQUE,
  status NVARCHAR(20) NOT NULL DEFAULT 'not_sent',
  created_at NVARCHAR(40) NOT NULL
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'wb_members_wishlist')
CREATE INDEX wb_members_wishlist ON dbo.wb_members(wishlist_id);

IF OBJECT_ID(N'dbo.wb_gifts', N'U') IS NULL
CREATE TABLE dbo.wb_gifts (
  id NVARCHAR(64) NOT NULL PRIMARY KEY,
  member_id NVARCHAR(64) NOT NULL,
  category_id NVARCHAR(64) NOT NULL,
  name NVARCHAR(400) NOT NULL,
  notes NVARCHAR(MAX) NOT NULL DEFAULT '',
  url NVARCHAR(2048) NOT NULL DEFAULT '',
  price FLOAT NULL,
  created_at NVARCHAR(40) NOT NULL
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'wb_gifts_member')
CREATE INDEX wb_gifts_member ON dbo.wb_gifts(member_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'wb_gifts_category')
CREATE INDEX wb_gifts_category ON dbo.wb_gifts(category_id);

IF OBJECT_ID(N'dbo.wb_outbox', N'U') IS NULL
CREATE TABLE dbo.wb_outbox (
  id NVARCHAR(64) NOT NULL PRIMARY KEY,
  to_email NVARCHAR(320) NOT NULL,
  subject NVARCHAR(1000) NOT NULL,
  text_body NVARCHAR(MAX) NOT NULL,
  html_body NVARCHAR(MAX) NOT NULL,
  created_at NVARCHAR(40) NOT NULL
);
`;

const globalForDb = globalThis as unknown as {
  wishbookDb?: Client;
  wishbookMssql?: Promise<sql.ConnectionPool>;
  wishbookSchema?: Promise<void>;
};

function azureConnectionString(): string | undefined {
  return process.env.AZURE_SQL_CONNECTION_STRING || undefined;
}

function isMssql(): boolean {
  return Boolean(azureConnectionString());
}

/* ---------- libSQL / SQLite (local development) ---------- */

function libsql(): Client {
  if (!globalForDb.wishbookDb) {
    const url = process.env.DATABASE_URL;
    if (!url && process.env.VERCEL) {
      throw new Error(
        "No database is configured. On Vercel the local SQLite file can't be used: set AZURE_SQL_CONNECTION_STRING in the project's environment variables.",
      );
    }
    globalForDb.wishbookDb = createClient({
      url: url || "file:wishbook.db",
      authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
    });
  }
  return globalForDb.wishbookDb;
}

/* ---------- Azure SQL / SQL Server ---------- */

function mssqlPool(): Promise<sql.ConnectionPool> {
  if (!globalForDb.wishbookMssql) {
    const config = sql.ConnectionPool.parseConnectionString(azureConnectionString()!);
    const pool = new sql.ConnectionPool({
      ...config,
      options: { ...config.options, encrypt: true },
      // Serverless Azure SQL can take up to a minute to wake from auto-pause.
      connectionTimeout: 60_000,
      requestTimeout: 30_000,
      pool: { max: 5, min: 0, idleTimeoutMillis: 10_000 },
    });
    globalForDb.wishbookMssql = pool.connect().catch((err) => {
      globalForDb.wishbookMssql = undefined;
      throw err;
    });
  }
  return globalForDb.wishbookMssql;
}

/**
 * Turns the app's portable SQL into T-SQL: "?" placeholders become @p1, @p2, ...
 * and "LIMIT n" becomes "OFFSET 0 ROWS FETCH NEXT n ROWS ONLY" (every LIMIT in the
 * app follows an ORDER BY, which T-SQL requires for this form).
 */
function toTsql(text: string): string {
  let i = 0;
  return text
    .replace(/\?/g, () => `@p${++i}`)
    .replace(/\bLIMIT\s+(\d+)/gi, "OFFSET 0 ROWS FETCH NEXT $1 ROWS ONLY");
}

function bind(req: sql.Request, args: InValue[]): sql.Request {
  args.forEach((v, i) => {
    const value = typeof v === "boolean" ? (v ? 1 : 0) : v;
    if (value === null || value === undefined) req.input(`p${i + 1}`, sql.NVarChar, null);
    else req.input(`p${i + 1}`, value as never);
  });
  return req;
}

/* ---------- Shared ---------- */

function ready(): Promise<void> {
  if (!globalForDb.wishbookSchema) {
    const init = isMssql()
      ? mssqlPool().then((p) => p.batch(MSSQL_SCHEMA)).then(() => undefined)
      : libsql().executeMultiple(SCHEMA);
    globalForDb.wishbookSchema = init.catch((err) => {
      globalForDb.wishbookSchema = undefined;
      throw err;
    });
  }
  return globalForDb.wishbookSchema;
}

export type Row = Record<string, unknown>;

export async function all<T = Row>(text: string, args: InValue[] = []): Promise<T[]> {
  await ready();
  if (isMssql()) {
    const rs = await bind((await mssqlPool()).request(), args).query(toTsql(text));
    return (rs.recordset ?? []) as T[];
  }
  const rs = await libsql().execute({ sql: text, args });
  return rs.rows.map((r) => ({ ...r }) as T);
}

export async function one<T = Row>(text: string, args: InValue[] = []): Promise<T | null> {
  const rows = await all<T>(text, args);
  return rows[0] ?? null;
}

export async function run(text: string, args: InValue[] = []): Promise<number> {
  await ready();
  if (isMssql()) {
    const rs = await bind((await mssqlPool()).request(), args).query(toTsql(text));
    return rs.rowsAffected.reduce((a, b) => a + b, 0);
  }
  const rs = await libsql().execute({ sql: text, args });
  return rs.rowsAffected;
}

/** Run several statements in one transaction. */
export async function batch(stmts: { sql: string; args?: InValue[] }[]): Promise<void> {
  if (stmts.length === 0) return;
  await ready();
  if (isMssql()) {
    const tx = new sql.Transaction(await mssqlPool());
    await tx.begin();
    try {
      for (const s of stmts) await bind(new sql.Request(tx), s.args ?? []).query(toTsql(s.sql));
      await tx.commit();
    } catch (err) {
      await tx.rollback().catch(() => {});
      throw err;
    }
    return;
  }
  await libsql().batch(
    stmts.map((s) => ({ sql: s.sql, args: s.args ?? [] })),
    "write",
  );
}
