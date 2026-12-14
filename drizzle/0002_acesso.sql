CREATE TABLE buyers(phone TEXT PRIMARY KEY, salt TEXT, digest TEXT, requested INTEGER, token TEXT, expires INTEGER);
--> statement-breakpoint
CREATE TABLE pin_limits(phone TEXT PRIMARY KEY, attempts INTEGER NOT NULL, until_ms INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX orders_phone ON orders(phone);
