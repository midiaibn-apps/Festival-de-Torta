CREATE TABLE sandbox_config(id INTEGER PRIMARY KEY,owner TEXT, pix TEXT DEFAULT '', recipient TEXT DEFAULT '', phase TEXT DEFAULT 'Fechada');
--> statement-breakpoint
CREATE TABLE sandbox_orders(id TEXT PRIMARY KEY, phone TEXT, names TEXT, status TEXT, created INTEGER, proof TEXT,method TEXT);
--> statement-breakpoint
CREATE TABLE sandbox_tickets(id TEXT PRIMARY KEY, code TEXT UNIQUE, oid TEXT, name TEXT, entered INTEGER);
--> statement-breakpoint
CREATE TABLE sandbox_pies(id TEXT PRIMARY KEY, category TEXT, name TEXT, UNIQUE(category,name));
--> statement-breakpoint
CREATE TABLE sandbox_votes(ticket TEXT, category TEXT, pie TEXT, PRIMARY KEY(ticket,category));
--> statement-breakpoint
CREATE TABLE sandbox_buyers(phone TEXT PRIMARY KEY, salt TEXT, digest TEXT, requested INTEGER, token TEXT, expires INTEGER);
--> statement-breakpoint
CREATE TABLE sandbox_pin_limits(phone TEXT PRIMARY KEY, attempts INTEGER NOT NULL, until_ms INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX sandbox_orders_phone ON sandbox_orders(phone);
