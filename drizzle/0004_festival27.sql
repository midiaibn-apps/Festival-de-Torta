CREATE TABLE festival27_config(id INTEGER PRIMARY KEY,owner TEXT, pix TEXT DEFAULT '', recipient TEXT DEFAULT '', phase TEXT DEFAULT 'Fechada');
--> statement-breakpoint
CREATE TABLE festival27_orders(id TEXT PRIMARY KEY, phone TEXT, names TEXT, status TEXT, created INTEGER, proof TEXT,method TEXT);
--> statement-breakpoint
CREATE TABLE festival27_tickets(id TEXT PRIMARY KEY, code TEXT UNIQUE, oid TEXT, name TEXT, entered INTEGER);
--> statement-breakpoint
CREATE TABLE festival27_pies(id TEXT PRIMARY KEY, category TEXT, name TEXT, UNIQUE(category,name));
--> statement-breakpoint
CREATE TABLE festival27_votes(ticket TEXT, category TEXT, pie TEXT, PRIMARY KEY(ticket,category));
--> statement-breakpoint
CREATE TABLE festival27_buyers(phone TEXT PRIMARY KEY, salt TEXT, digest TEXT, requested INTEGER, token TEXT, expires INTEGER);
--> statement-breakpoint
CREATE TABLE festival27_pin_limits(phone TEXT PRIMARY KEY, attempts INTEGER NOT NULL, until_ms INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX festival27_orders_phone ON festival27_orders(phone);

--> statement-breakpoint
CREATE INDEX festival27_ticket_order ON festival27_tickets(oid);
