import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Store } from '@ngrx/store';
import { AuthService } from '../../services/shop.services';
import { selectCartCount } from '../../store/cart.store';
import { Router } from '@angular/router';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, CommonModule],
  template: `
    <nav class="navbar">
      <a routerLink="/" class="brand">🛒 ShopFlow</a>
      <div class="nav-links">
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}">Products</a>
        <a routerLink="/orders" routerLinkActive="active" *ngIf="auth.isLoggedIn">Orders</a>
        <a routerLink="/admin" routerLinkActive="active" *ngIf="auth.isAdmin">Admin</a>
      </div>
      <div class="nav-actions">
        <a routerLink="/cart" class="cart-btn" data-cy="cart-icon">
          🛍️ <span class="cart-badge" data-cy="cart-count" *ngIf="(cartCount$ | async)! > 0">{{cartCount$ | async}}</span>
        </a>
        <ng-container *ngIf="auth.isLoggedIn; else loginBtn">
          <span class="user-name">{{auth.currentUser?.full_name}}</span>
          <button class="btn-logout" (click)="logout()">Logout</button>
        </ng-container>
        <ng-template #loginBtn>
          <a routerLink="/login" class="btn-login">Login</a>
          <a routerLink="/register" class="btn-register">Register</a>
        </ng-template>
      </div>
    </nav>
  `,
  styles: [`
    .navbar { display:flex; align-items:center; justify-content:space-between; padding:16px 24px; background:#0f172a; border-bottom:1px solid #1e293b; position:sticky; top:0; z-index:100; }
    .brand { color:#38bdf8; font-weight:700; font-size:20px; text-decoration:none; }
    .nav-links { display:flex; gap:24px; }
    .nav-links a { color:#94a3b8; text-decoration:none; font-size:14px; transition:color 0.2s; }
    .nav-links a:hover, .nav-links a.active { color:#e2e8f0; }
    .nav-actions { display:flex; align-items:center; gap:16px; }
    .cart-btn { position:relative; font-size:20px; text-decoration:none; }
    .cart-badge { position:absolute; top:-8px; right:-8px; background:#38bdf8; color:#020817; border-radius:50%; width:18px; height:18px; font-size:11px; display:flex; align-items:center; justify-content:center; font-weight:700; }
    .user-name { color:#94a3b8; font-size:13px; }
    .btn-logout { background:transparent; border:1px solid #334155; color:#94a3b8; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:13px; }
    .btn-login { color:#38bdf8; text-decoration:none; font-size:13px; }
    .btn-register { background:#38bdf8; color:#020817; padding:6px 14px; border-radius:6px; text-decoration:none; font-size:13px; font-weight:600; }
  `]
})
export class NavbarComponent {
  cartCount$ = this.store.select(selectCartCount);
  constructor(public auth: AuthService, private store: Store, private router: Router) {}
  logout() { this.auth.logout(); this.router.navigate(['/']); }
}