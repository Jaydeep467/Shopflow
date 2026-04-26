import { query, getClient } from '../models/database';
import { ProductService } from './product.service';

export interface OrderItem { productId: string; quantity: number; }
export interface CreateOrderDto { userId: string; items: OrderItem[]; shippingAddress: object; }

export const OrderService = {

  async createOrder(dto: CreateOrderDto) {
    const client = await getClient();
    try {
      await client.query('BEGIN');
      let totalAmount = 0;
      const itemsWithPrice: Array<OrderItem & { unitPrice: number; name: string }> = [];

      for (const item of dto.items) {
        const productRes = await client.query(
          'SELECT id, name, price, stock FROM products WHERE id = $1 AND is_active = true',
          [item.productId]
        );
        if (productRes.rows.length === 0) throw new Error(`Product ${item.productId} not found`);
        const product = productRes.rows[0];
        if (product.stock < item.quantity) throw new Error(`Insufficient stock for ${product.name}`);
        totalAmount += product.price * item.quantity;
        itemsWithPrice.push({ ...item, unitPrice: product.price, name: product.name });
      }

      const orderRes = await client.query(
        `INSERT INTO orders (user_id, total_amount, shipping_address, status)
         VALUES ($1, $2, $3, 'pending') RETURNING *`,
        [dto.userId, totalAmount.toFixed(2), JSON.stringify(dto.shippingAddress)]
      );
      const order = orderRes.rows[0];

      for (const item of itemsWithPrice) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES ($1, $2, $3, $4)`,
          [order.id, item.productId, item.quantity, item.unitPrice]
        );
        const updated = await ProductService.updateStock(item.productId, item.quantity, client);
        if (!updated) throw new Error(`Stock conflict for ${item.name} — please retry`);
      }

      await client.query('COMMIT');
      await ProductService.invalidateProductCache();
      return { ...order, items: itemsWithPrice };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async getOrdersByUser(userId: string) {
    const res = await query(
      `SELECT o.*, json_agg(json_build_object('id', oi.id, 'product_id', oi.product_id,
        'quantity', oi.quantity, 'unit_price', oi.unit_price, 'name', p.name, 'image_url', p.image_url)) as items
       FROM orders o LEFT JOIN order_items oi ON o.id = oi.order_id LEFT JOIN products p ON oi.product_id = p.id
       WHERE o.user_id = $1 GROUP BY o.id ORDER BY o.created_at DESC`, [userId]
    );
    return res.rows;
  },

  async getOrderById(orderId: string, userId: string) {
    const res = await query(
      `SELECT o.*, json_agg(json_build_object('id', oi.id, 'product_id', oi.product_id,
        'quantity', oi.quantity, 'unit_price', oi.unit_price, 'name', p.name, 'image_url', p.image_url)) as items
       FROM orders o LEFT JOIN order_items oi ON o.id = oi.order_id LEFT JOIN products p ON oi.product_id = p.id
       WHERE o.id = $1 AND o.user_id = $2 GROUP BY o.id`, [orderId, userId]
    );
    return res.rows[0] || null;
  },

  async updateOrderStatus(orderId: string, status: string, paymentIntentId?: string) {
    const res = await query(
      `UPDATE orders SET status = $1, stripe_payment_intent_id = COALESCE($2, stripe_payment_intent_id), updated_at = NOW()
       WHERE id = $3 RETURNING *`, [status, paymentIntentId || null, orderId]
    );
    return res.rows[0];
  },

  async getAllOrders(page = 1, limit = 20, status?: string) {
    const conditions = status ? `WHERE o.status = '${status}'` : '';
    const offset = (page - 1) * limit;
    const [ordersRes, countRes] = await Promise.all([
      query(
        `SELECT o.*, u.email, u.full_name, COUNT(oi.id) as item_count
         FROM orders o JOIN users u ON o.user_id = u.id LEFT JOIN order_items oi ON o.id = oi.order_id
         ${conditions} GROUP BY o.id, u.email, u.full_name ORDER BY o.created_at DESC LIMIT $1 OFFSET $2`,
        [limit, offset]
      ),
      query(`SELECT COUNT(*) FROM orders o ${conditions}`),
    ]);
    return { orders: ordersRes.rows, total: parseInt(countRes.rows[0].count), page, totalPages: Math.ceil(parseInt(countRes.rows[0].count) / limit) };
  },

  async getAdminStats() {
    const [revenue, orders, users, topProducts] = await Promise.all([
      query(`SELECT SUM(total_amount) as total_revenue, COUNT(*) as total_orders, AVG(total_amount) as avg_order_value FROM orders WHERE status != 'cancelled'`),
      query(`SELECT status, COUNT(*) as count FROM orders GROUP BY status`),
      query(`SELECT COUNT(*) as total FROM users WHERE role = 'customer'`),
      query(`SELECT p.name, SUM(oi.quantity) as units_sold, SUM(oi.quantity * oi.unit_price) as revenue FROM order_items oi JOIN products p ON oi.product_id = p.id GROUP BY p.id, p.name ORDER BY units_sold DESC LIMIT 5`),
    ]);
    return { revenue: revenue.rows[0], ordersByStatus: orders.rows, totalUsers: parseInt(users.rows[0].total), topProducts: topProducts.rows };
  },
};