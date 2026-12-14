-- Wishbook tables for Azure SQL Database. The app creates these automatically on first use;
-- run this yourself only if the app's database login is not allowed to create tables.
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
