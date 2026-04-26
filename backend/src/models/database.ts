import { Pool, PoolClient } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

export const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME     || 'shopflow',
  user:     process.env.DB_USER     || 'sf_user',
  password: process.env.DB_PASS     || 'sf_pass',
  max:      20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

export const CREATE_TABLES_SQL = `
  CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

  CREATE TABLE IF NOT EXISTS users (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name     VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'customer',
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS categories (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS products (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name          VARCHAR(255) NOT NULL,
    description   TEXT,
    price         DECIMAL(10,2) NOT NULL CHECK (price >= 0),
    stock         INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    category_id   INTEGER REFERENCES categories(id),
    image_url     VARCHAR(500),
    is_active     BOOLEAN NOT NULL DEFAULT true,
    version       INTEGER NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS orders (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id),
    status          VARCHAR(30) NOT NULL DEFAULT 'pending',
    total_amount    DECIMAL(10,2) NOT NULL,
    stripe_payment_intent_id VARCHAR(255),
    shipping_address JSONB,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id          SERIAL PRIMARY KEY,
    order_id    UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id  UUID NOT NULL REFERENCES products(id),
    quantity    INTEGER NOT NULL CHECK (quantity > 0),
    unit_price  DECIMAL(10,2) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS refresh_tokens (
    id          SERIAL PRIMARY KEY,
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token       VARCHAR(500) UNIQUE NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE INDEX IF NOT EXISTS idx_products_category   ON products(category_id);
  CREATE INDEX IF NOT EXISTS idx_products_active     ON products(is_active);
  CREATE INDEX IF NOT EXISTS idx_products_price      ON products(price);
  CREATE INDEX IF NOT EXISTS idx_orders_user         ON orders(user_id);
  CREATE INDEX IF NOT EXISTS idx_orders_status       ON orders(status);
  CREATE INDEX IF NOT EXISTS idx_order_items_order   ON order_items(order_id);
  CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);
  CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);
`;

export const SEED_DATA_SQL = `
  INSERT INTO categories (name, description) VALUES
    ('Electronics',   'Gadgets and electronic devices'),
    ('Clothing',      'Fashion and apparel'),
    ('Books',         'Books and educational materials'),
    ('Home & Garden', 'Home improvement and garden'),
    ('Sports',        'Sports and fitness equipment')
  ON CONFLICT (name) DO NOTHING;

  INSERT INTO products (name, description, price, stock, category_id, image_url) VALUES
    ('MacBook Pro 14"',    'Apple M3 Pro chip, 18GB RAM',         1999.99, 50,  1, 'https://picsum.photos/seed/mac/400/300'),
    ('iPhone 15 Pro',      'A17 Pro chip, titanium design',        999.99, 100, 1, 'https://picsum.photos/seed/iphone/400/300'),
    ('Sony WH-1000XM5',    'Industry-leading noise cancellation',  349.99, 75,  1, 'https://picsum.photos/seed/sony/400/300'),
    ('Nike Air Max 270',   'Lightweight running shoes',            129.99, 200, 2, 'https://picsum.photos/seed/nike/400/300'),
    ('Levi''s 501 Jeans',  'Classic straight fit denim',            69.99, 150, 2, 'https://picsum.photos/seed/levis/400/300'),
    ('Clean Code',         'A Handbook of Agile Software',          45.99, 300, 3, 'https://picsum.photos/seed/book1/400/300'),
    ('The Pragmatic Prog.','Your journey to mastery',               49.99, 250, 3, 'https://picsum.photos/seed/book2/400/300'),
    ('Dyson V15 Detect',   'Intelligent cordless vacuum',          699.99, 30,  4, 'https://picsum.photos/seed/dyson/400/300'),
    ('Peloton Bike+',      'Connected fitness bike',              2495.00, 15,  5, 'https://picsum.photos/seed/peloton/400/300'),
    ('Yoga Mat Pro',       'Non-slip premium yoga mat',             89.99, 500, 5, 'https://picsum.photos/seed/yoga/400/300')
  ON CONFLICT DO NOTHING;
`;

export async function query(text: string, params?: unknown[]) {
  const start = Date.now();
  const res   = await pool.query(text, params);
  const dur   = Date.now() - start;
  if (dur > 1000) console.warn('Slow query detected', { text, dur });
  return res;
}

export async function getClient(): Promise<PoolClient> {
  return pool.connect();
}

export async function createTables(): Promise<void> {
  await pool.query(CREATE_TABLES_SQL);
  await pool.query(SEED_DATA_SQL);
  console.log('✅ Database tables created and seeded');
}