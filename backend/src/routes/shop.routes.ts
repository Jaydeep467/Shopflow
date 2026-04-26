import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { ProductService } from '../services/product.service';
import { OrderService } from '../services/order.service';
import { authenticate, requireAdmin } from '../middleware/auth';
import Stripe from 'stripe';

const productRouter = Router();
const orderRouter   = Router();
const adminRouter   = Router();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder', { apiVersion: '2023-10-16' as any });

productRouter.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await ProductService.getProducts({
      category:  req.query.category  ? parseInt(req.query.category  as string) : undefined,
      minPrice:  req.query.minPrice  ? parseFloat(req.query.minPrice as string) : undefined,
      maxPrice:  req.query.maxPrice  ? parseFloat(req.query.maxPrice as string) : undefined,
      search:    req.query.search    as string,
      page:      req.query.page      ? parseInt(req.query.page      as string) : 1,
      limit:     req.query.limit     ? parseInt(req.query.limit     as string) : 12,
      sortBy:    req.query.sortBy    as string,
      sortOrder: (req.query.sortOrder as 'ASC' | 'DESC') || 'DESC',
    });
    res.json(result);
  } catch { res.status(500).json({ error: 'Failed to fetch products' }); }
});

productRouter.get('/categories', async (_req: Request, res: Response): Promise<void> => {
  try { res.json(await ProductService.getCategories()); }
  catch { res.status(500).json({ error: 'Failed to fetch categories' }); }
});

productRouter.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await ProductService.getProductById(req.params.id);
    if (!product) { res.status(404).json({ error: 'Product not found' }); return; }
    res.json(product);
  } catch { res.status(500).json({ error: 'Failed to fetch product' }); }
});

orderRouter.post('/',
  authenticate,
  body('items').isArray({ min: 1 }),
  body('items.*.productId').isUUID(),
  body('items.*.quantity').isInt({ min: 1 }),
  body('shippingAddress').isObject(),
  async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) { res.status(400).json({ errors: errors.array() }); return; }
    try {
      const order = await OrderService.createOrder({ userId: req.user!.userId, items: req.body.items, shippingAddress: req.body.shippingAddress });
      res.status(201).json(order);
    } catch (err: any) { res.status(400).json({ error: err.message }); }
  }
);

orderRouter.get('/', authenticate, async (req: Request, res: Response): Promise<void> => {
  try { res.json(await OrderService.getOrdersByUser(req.user!.userId)); }
  catch { res.status(500).json({ error: 'Failed to fetch orders' }); }
});

orderRouter.get('/:id', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const order = await OrderService.getOrderById(req.params.id, req.user!.userId);
    if (!order) { res.status(404).json({ error: 'Order not found' }); return; }
    res.json(order);
  } catch { res.status(500).json({ error: 'Failed to fetch order' }); }
});

orderRouter.post('/payment/create-intent', authenticate, body('orderId').isUUID(),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const order = await OrderService.getOrderById(req.body.orderId, req.user!.userId);
      if (!order) { res.status(404).json({ error: 'Order not found' }); return; }
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(order.total_amount * 100), currency: 'usd',
        metadata: { orderId: order.id, userId: req.user!.userId },
      });
      await OrderService.updateOrderStatus(order.id, 'payment_pending', paymentIntent.id);
      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  }
);

adminRouter.get('/stats', authenticate, requireAdmin, async (_req, res) => {
  try { res.json(await OrderService.getAdminStats()); }
  catch { res.status(500).json({ error: 'Failed to fetch stats' }); }
});

adminRouter.get('/orders', authenticate, requireAdmin, async (req, res) => {
  try {
    res.json(await OrderService.getAllOrders(
      req.query.page   ? parseInt(req.query.page   as string) : 1,
      req.query.limit  ? parseInt(req.query.limit  as string) : 20,
      req.query.status as string,
    ));
  } catch { res.status(500).json({ error: 'Failed to fetch orders' }); }
});

adminRouter.patch('/orders/:id/status', authenticate, requireAdmin,
  body('status').isIn(['pending','processing','shipped','delivered','cancelled']),
  async (req, res) => {
    try { res.json(await OrderService.updateOrderStatus(req.params.id, req.body.status)); }
    catch { res.status(500).json({ error: 'Failed to update order' }); }
  }
);

export { productRouter, orderRouter, adminRouter };