import { createClient } from 'redis';
import { query } from '../models/database';

const redis = createClient({
  socket: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
  },
});

redis.on('error', () => {});
redis.connect().catch(() => console.warn('Redis not available, caching disabled'));

const CACHE_TTL = 300;

async function cacheGet<T>(key: string): Promise<T | null> {
  try { const val = await redis.get(key); return val ? JSON.parse(val) : null; }
  catch { return null; }
}

async function cacheSet(key: string, value: unknown): Promise<void> {
  try { await redis.setEx(key, CACHE_TTL, JSON.stringify(value)); } catch {}
}

async function cacheInvalidate(pattern: string): Promise<void> {
  try { const keys = await redis.keys(pattern); if (keys.length > 0) await redis.del(keys); } catch {}
}

export interface ProductFilters {
  category?:  number;
  minPrice?:  number;
  maxPrice?:  number;
  search?:    string;
  page?:      number;
  limit?:     number;
  sortBy?:    string;
  sortOrder?: 'ASC' | 'DESC';
}

export const ProductService = {

  async getProducts(filters: ProductFilters = {}) {
    const cacheKey = `products:${JSON.stringify(filters)}`;
    const cached   = await cacheGet(cacheKey);
    if (cached) return { ...cached as object, fromCache: true };

    const { category, minPrice, maxPrice, search, page = 1, limit = 12, sortBy = 'created_at', sortOrder = 'DESC' } = filters;
    const conditions: string[] = ['p.is_active = true'];
    const params: unknown[]    = [];
    let   paramIdx             = 1;

    if (category) { conditions.push(`p.category_id = $${paramIdx++}`); params.push(category); }
    if (minPrice) { conditions.push(`p.price >= $${paramIdx++}`);       params.push(minPrice); }
    if (maxPrice) { conditions.push(`p.price <= $${paramIdx++}`);       params.push(maxPrice); }
    if (search)   {
      conditions.push(`(p.name ILIKE $${paramIdx} OR p.description ILIKE $${paramIdx++})`);
      params.push(`%${search}%`);
    }

    const WHERE    = conditions.join(' AND ');
    const OFFSET   = (page - 1) * limit;
    const validSortColumns: Record<string, string> = { price: 'p.price', name: 'p.name', created_at: 'p.created_at' };
    const ORDER_COL = validSortColumns[sortBy] || 'p.created_at';

    const [productsRes, countRes] = await Promise.all([
      query(
        `SELECT p.*, c.name as category_name FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         WHERE ${WHERE} ORDER BY ${ORDER_COL} ${sortOrder}
         LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
        [...params, limit, OFFSET]
      ),
      query(`SELECT COUNT(*) FROM products p WHERE ${WHERE}`, params),
    ]);

    const result = { products: productsRes.rows, total: parseInt(countRes.rows[0].count), page, totalPages: Math.ceil(parseInt(countRes.rows[0].count) / limit), fromCache: false };
    await cacheSet(cacheKey, result);
    return result;
  },

  async getProductById(id: string) {
    const cached = await cacheGet(`product:${id}`);
    if (cached) return cached;
    const res = await query(
      `SELECT p.*, c.name as category_name FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id = $1 AND p.is_active = true`, [id]
    );
    if (res.rows.length === 0) return null;
    await cacheSet(`product:${id}`, res.rows[0]);
    return res.rows[0];
  },

  async getCategories() {
    const cached = await cacheGet('categories');
    if (cached) return cached;
    const res = await query('SELECT * FROM categories ORDER BY name');
    await cacheSet('categories', res.rows);
    return res.rows;
  },

  async updateStock(productId: string, quantity: number, client: any): Promise<boolean> {
    const res = await client.query(
      `UPDATE products SET stock = stock - $1, version = version + 1, updated_at = NOW()
       WHERE id = $2 AND stock >= $1 RETURNING id`,
      [quantity, productId]
    );
    return res.rowCount! > 0;
  },

  async invalidateProductCache(): Promise<void> {
    await cacheInvalidate('products:*');
  },
};