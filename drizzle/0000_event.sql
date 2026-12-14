CREATE TABLE config(id INTEGER PRIMARY KEY,owner TEXT, pix TEXT DEFAULT '', recipient TEXT DEFAULT '', phase TEXT DEFAULT 'Fechada');
--> statement-breakpoint
CREATE TABLE orders(id TEXT PRIMARY KEY, phone TEXT, names TEXT, status TEXT, created INTEGER, proof TEXT);
--> statement-breakpoint
CREATE TABLE tickets(id TEXT PRIMARY KEY, code TEXT UNIQUE, oid TEXT, name TEXT, entered INTEGER);
--> statement-breakpoint
CREATE TABLE pies(id TEXT PRIMARY KEY, category TEXT, name TEXT, UNIQUE(category,name));
--> statement-breakpoint
CREATE TABLE votes(ticket TEXT, category TEXT, pie TEXT, PRIMARY KEY(ticket,category));
