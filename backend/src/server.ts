import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import dotenv from 'dotenv';
import { createTables } from './models/database';
import authRouter from './routes/auth.routes';
import { productRouter, orderRouter, adminRouter } from './routes/shop.routes';
import { inventoryWS } from './services/websocket.service';

dotenv.config();

const app    = express();
const server = createServer(app);
const PORT   = process.env.PORT || 3000;

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:4200' }));
app.use(express.json());
app.use(morgan('dev'));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100, message: { error: 'Too many requests' } }));

app.use('/api/auth',     authRouter);
app.use('/api/products', productRouter);
app.use('/api/orders',   orderRouter);
app.use('/api/admin',    adminRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'ShopFlow API', timestamp: new Date().toISOString() });
});

inventoryWS.initialize(server);

async function start() {
  try {
    await createTables();
    server.listen(PORT, () => {
      console.log(`🛒 ShopFlow API running on http://localhost:${PORT}`);
      console.log(`🔌 WebSocket running on ws://localhost:${PORT}/ws`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
export { app, server };