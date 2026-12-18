-- Cloudflare D1 (SQLite) schema for Greenline Ledger

CREATE TABLE IF NOT EXISTS sellers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT 'emerald',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sales (
  id TEXT PRIMARY KEY,
  seller_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_type TEXT NOT NULL CHECK (customer_type IN ('gang', 'civilian')),
  gang_name TEXT NOT NULL DEFAULT '',
  packets_sold REAL NOT NULL,
  total_received REAL NOT NULL,
  cost_per_packet REAL NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  sold_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sales_seller_id ON sales(seller_id);
CREATE INDEX IF NOT EXISTS idx_sales_sold_at ON sales(sold_at DESC);
CREATE INDEX IF NOT EXISTS idx_sales_customer_type ON sales(customer_type);

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  cost_per_packet REAL NOT NULL DEFAULT 150,
  civilian_price_per_packet REAL NOT NULL DEFAULT 350,
  gang_price_per_packet REAL NOT NULL DEFAULT 280,
  team_pin TEXT NOT NULL DEFAULT ''
);

INSERT OR IGNORE INTO settings (id, cost_per_packet, civilian_price_per_packet, gang_price_per_packet, team_pin)
VALUES (1, 150, 350, 280, '');

-- Optional starter sellers (remove or customize before deploying)
INSERT OR IGNORE INTO sellers (id, name, role, color, created_at) VALUES
  ('seller-marcus', 'Marcus Vance', 'Lead Runner', 'emerald', datetime('now')),
  ('seller-elena', 'Elena Rios', 'Gang Liaison', 'amber', datetime('now')),
  ('seller-trey', 'Trey Carter', 'Night Shift', 'sky', datetime('now')),
  ('seller-nina', 'Nina Patel', 'Vinewood Route', 'teal', datetime('now')),
  ('seller-cole', 'Cole Bennett', 'Paleto Supply', 'violet', datetime('now'));
