import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService } from '../../services/shop.services';
import { AdminStats } from '../../models/shop.models';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="admin-page">
      <h1>⚙️ Admin Dashboard</h1>
      <div class="loading" *ngIf="loading">Loading stats...</div>
      <ng-container *ngIf="!loading && stats">
        <!-- KPI Row -->
        <div class="kpi-row">
          <div class="kpi-card">
            <p class="kpi-label">Total Revenue</p>
            <p class="kpi-value" data-cy="total-revenue">\${{stats.revenue.total_revenue | number:'1.2-2'}}</p>
          </div>
          <div class="kpi-card">
            <p class="kpi-label">Total Orders</p>
            <p class="kpi-value" data-cy="total-orders">{{stats.revenue.total_orders}}</p>
          </div>
          <div class="kpi-card">
            <p class="kpi-label">Avg Order Value</p>
            <p class="kpi-value">\${{stats.revenue.avg_order_value | number:'1.2-2'}}</p>
          </div>
          <div class="kpi-card">
            <p class="kpi-label">Total Customers</p>
            <p class="kpi-value" data-cy="total-users">{{stats.totalUsers}}</p>
          </div>
        </div>

        <!-- Orders by Status -->
        <div class="section">
          <h2>Orders by Status</h2>
          <div class="status-grid">
            <div class="status-card" *ngFor="let s of stats.ordersByStatus">
              <span class="status-name">{{s.status | uppercase}}</span>
              <span class="status-count">{{s.count}}</span>
            </div>
          </div>
        </div>

        <!-- Top Products -->
        <div class="section">
          <h2>Top Products</h2>
          <table class="products-table">
            <thead>
              <tr><th>Product</th><th>Units Sold</th><th>Revenue</th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let p of stats.topProducts">
                <td>{{p.name}}</td>
                <td>{{p.units_sold}}</td>
                <td>\${{p.revenue | number:'1.2-2'}}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Recent Orders -->
        <div class="section">
          <h2>Recent Orders</h2>
          <div class="loading" *ngIf="ordersLoading">Loading orders...</div>
          <table class="products-table" *ngIf="!ordersLoading">
            <thead>
              <tr><th>Order ID</th><th>Customer</th><th>Amount</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let order of orders">
                <td>#{{order.id?.slice(0,8)}}</td>
                <td>{{order.email}}</td>
                <td>\${{order.total_amount}}</td>
                <td><span class="status-badge" [class]="order.status">{{order.status}}</span></td>
                <td>
                  <select (change)="updateStatus(order.id, $any($event.target).value)" class="status-select">
                    <option value="">Update status</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </ng-container>
    </div>
  `,
  styles: [`
    .admin-page { max-width:1200px; margin:0 auto; }
    h1 { color:#f1f5f9; margin-bottom:24px; }
    h2 { color:#94a3b8; font-size:14px; text-transform:uppercase; letter-spacing:1px; margin:0 0 16px; }
    .loading { color:#64748b; padding:40px; text-align:center; }
    .kpi-row { display:grid; grid-template-columns:repeat(4,1fr); gap:16px; margin-bottom:24px; }
    .kpi-card { background:#0f172a; border:1px solid #1e293b; border-radius:12px; padding:20px; }
    .kpi-label { color:#64748b; font-size:11px; text-transform:uppercase; letter-spacing:1px; margin:0 0 8px; }
    .kpi-value { color:#38bdf8; font-size:26px; font-weight:700; margin:0; }
    .section { background:#0f172a; border:1px solid #1e293b; border-radius:12px; padding:20px; margin-bottom:16px; }
    .status-grid { display:flex; gap:12px; flex-wrap:wrap; }
    .status-card { background:#1e293b; border-radius:8px; padding:12px 20px; display:flex; gap:12px; align-items:center; }
    .status-name { color:#94a3b8; font-size:12px; text-transform:uppercase; }
    .status-count { color:#e2e8f0; font-weight:700; font-size:18px; }
    .products-table { width:100%; border-collapse:collapse; font-size:13px; }
    .products-table th { text-align:left; color:#64748b; padding:8px 12px; border-bottom:1px solid #1e293b; font-size:11px; text-transform:uppercase; }
    .products-table td { padding:10px 12px; color:#cbd5e1; border-bottom:1px solid #0f172a; }
    .status-badge { padding:2px 8px; border-radius:4px; font-size:11px; font-weight:700; }
    .pending { background:#1e293b; color:#fbbf24; }
    .processing { background:#1e3a5f; color:#38bdf8; }
    .shipped,.delivered { background:#1e3a2f; color:#34d399; }
    .cancelled { background:#3a1e1e; color:#f87171; }
    .status-select { background:#1e293b; border:1px solid #334155; border-radius:6px; color:#94a3b8; padding:4px 8px; font-size:12px; cursor:pointer; }
  `]
})
export class AdminComponent implements OnInit {
  stats:         AdminStats | null = null;
  orders:        any[]             = [];
  loading        = true;
  ordersLoading  = true;

  constructor(private adminService: AdminService) {}

  ngOnInit() {
    this.adminService.getStats().subscribe({
      next: (s) => { this.stats = s; this.loading = false; },
      error: () => this.loading = false,
    });
    this.adminService.getOrders().subscribe({
      next: (res) => { this.orders = res.orders; this.ordersLoading = false; },
      error: () => this.ordersLoading = false,
    });
  }

  updateStatus(orderId: string, status: string) {
    if (!status) return;
    this.adminService.updateOrderStatus(orderId, status).subscribe({
      next: (updated) => {
        this.orders = this.orders.map(o => o.id === orderId ? { ...o, status: updated.status } : o);
      }
    });
  }
}