import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';

interface InventoryUpdate { productId: string; stock: number; event: 'stock_update' | 'low_stock' | 'out_of_stock'; }

class InventoryWebSocketService {
  private wss:     WebSocketServer | null = null;
  private clients: Set<WebSocket>         = new Set();

  initialize(server: Server): void {
    this.wss = new WebSocketServer({ server, path: '/ws' });
    this.wss.on('connection', (ws: WebSocket) => {
      this.clients.add(ws);
      ws.send(JSON.stringify({ type: 'connected', message: 'ShopFlow inventory feed active' }));
      ws.on('close', () => this.clients.delete(ws));
      ws.on('error', () => this.clients.delete(ws));
    });
  }

  broadcast(update: InventoryUpdate): void {
    const message = JSON.stringify({ type: 'inventory_update', data: update });
    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) client.send(message);
    });
  }

  notifyStockUpdate(productId: string, newStock: number): void {
    let event: InventoryUpdate['event'] = 'stock_update';
    if (newStock === 0) event = 'out_of_stock';
    if (newStock <= 5)  event = 'low_stock';
    this.broadcast({ productId, stock: newStock, event });
  }
}

export const inventoryWS = new InventoryWebSocketService();