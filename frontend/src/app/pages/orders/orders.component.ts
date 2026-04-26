import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrderService } from '../../services/shop.services';
import { Order } from '../../models/shop.models';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="orders-page">
      <h1>My Orders</h1>
      <div class="loading" *ngIf="loading">Loading orders...</div>
      <div class="empty" *ngIf="!loading && orders.length === 0">No orders yet.</div>
      <div class="order-card" *ngFor="let order of orders">
        <div class="order-header">
          <div>
            <span class="order-id">#{{order.id.slice(0,8)}}</span>
            <span class="order-date">{{order.created_at | date:'mediumDate'}}</span>
          </div>
          <div>
            <span class="status" [class]="order.status">{{order.status | uppercase}}</span>
            <span class="total">\${{order.total_amount}}</span>
          </div>
        </div>
        <div class="order-items">
          <div class="order-item" *ngFor="let item of order.items">
            <img [src]="item.image_url" [alt]="item.name" />
            <span>{{item.name}}</span>
            <span>x{{item.quantity}}</span>
            <span>\${{item.unit_price}}</span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .orders-page { max-width:800px; margin:0 auto; }
    h1 { color:#f1f5f9; margin-bottom:24px; }
    .loading, .empty { color:#64748b; padding:40px; text-align:center; }
    .order-card { background:#0f172a; border:1px solid #1e293b; border-radius:12px; padding:20px; margin-bottom:16px; }
    .order-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; }
    .order-id { color:#38bdf8; font-weight:700; margin-right:12px; }
    .order-date { color:#64748b; font-size:13px; }
    .status { padding:3px 10px; border-radius:4px; font-size:11px; font-weight:700; margin-right:12px; }
    .pending { background:#1e293b; color:#fbbf24; }
    .processing { background:#1e3a5f; color:#38bdf8; }
    .shipped { background:#1e3a2f; color:#34d399; }
    .delivered { background:#1e3a2f; color:#34d399; }
    .cancelled { background:#3a1e1e; color:#f87171; }
    .total { color:#38bdf8; font-weight:700; font-size:18px; }
    .order-item { display:flex; align-items:center; gap:12px; padding:8px 0; border-bottom:1px solid #1e293b; color:#94a3b8; font-size:13px; }
    .order-item img { width:40px; height:40px; object-fit:cover; border-radius:6px; }
    .order-item span:nth-child(2) { flex:1; color:#e2e8f0; }
  `]
})
export class OrdersComponent implements OnInit {
  orders: Order[] = [];
  loading = true;

  constructor(private orderService: OrderService) {}

  ngOnInit() {
    this.orderService.getMyOrders().subscribe({
      next: (orders) => { this.orders = orders; this.loading = false; },
      error: () => this.loading = false,
    });
  }
}