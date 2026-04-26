import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { CartActions, selectCartItems, selectCartTotal, selectCartEmpty } from '../../store/cart.store';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="cart-page">
      <h1>🛍️ Your Cart</h1>
      <p class="empty" data-cy="cart-empty-message" *ngIf="(empty$ | async)">
        Your cart is empty. <a routerLink="/">Continue shopping</a>
      </p>
      <div class="cart-content" *ngIf="!(empty$ | async)">
        <div class="cart-items">
          <div class="cart-item" *ngFor="let item of (items$ | async)">
            <img [src]="item.product.image_url" [alt]="item.product.name" />
            <div class="item-info">
              <h3>{{item.product.name}}</h3>
              <p class="item-price">\${{item.product.price}}</p>
            </div>
            <div class="item-qty">
              <button (click)="updateQty(item.product.id, item.quantity - 1)">-</button>
              <span>{{item.quantity}}</span>
              <button (click)="updateQty(item.product.id, item.quantity + 1)">+</button>
            </div>
            <p class="item-total">\${{(item.product.price * item.quantity).toFixed(2)}}</p>
            <button class="remove-btn" data-cy="remove-item-btn" (click)="remove(item.product.id)">✕</button>
          </div>
        </div>
        <div class="cart-summary">
          <h2>Order Summary</h2>
          <div class="summary-row">
            <span>Total</span>
            <span class="total" data-cy="cart-total">\${{(total$ | async)?.toFixed(2)}}</span>
          </div>
          <a routerLink="/checkout" class="checkout-btn">Proceed to Checkout →</a>
          <button class="clear-btn" (click)="clear()">Clear Cart</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .cart-page { max-width:1000px; margin:0 auto; }
    h1 { color:#f1f5f9; margin-bottom:24px; }
    .empty { color:#64748b; } .empty a { color:#38bdf8; }
    .cart-content { display:grid; grid-template-columns:1fr 300px; gap:24px; }
    .cart-item { display:flex; align-items:center; gap:16px; padding:16px; background:#0f172a; border:1px solid #1e293b; border-radius:12px; margin-bottom:12px; }
    .cart-item img { width:70px; height:70px; object-fit:cover; border-radius:8px; }
    .item-info { flex:1; }
    .item-info h3 { color:#e2e8f0; font-size:14px; margin:0 0 4px; }
    .item-price { color:#64748b; font-size:13px; margin:0; }
    .item-qty { display:flex; align-items:center; gap:8px; }
    .item-qty button { width:28px; height:28px; background:#1e293b; border:none; border-radius:4px; color:#e2e8f0; cursor:pointer; font-size:16px; }
    .item-qty span { color:#e2e8f0; min-width:24px; text-align:center; }
    .item-total { color:#38bdf8; font-weight:700; min-width:70px; text-align:right; }
    .remove-btn { background:transparent; border:none; color:#f87171; cursor:pointer; font-size:16px; }
    .cart-summary { background:#0f172a; border:1px solid #1e293b; border-radius:12px; padding:24px; height:fit-content; }
    .cart-summary h2 { color:#e2e8f0; margin:0 0 20px; }
    .summary-row { display:flex; justify-content:space-between; margin-bottom:20px; color:#94a3b8; }
    .total { color:#38bdf8; font-size:20px; font-weight:700; }
    .checkout-btn { display:block; text-align:center; background:#38bdf8; color:#020817; padding:12px; border-radius:8px; text-decoration:none; font-weight:700; margin-bottom:12px; }
    .clear-btn { width:100%; padding:10px; background:transparent; border:1px solid #334155; border-radius:8px; color:#94a3b8; cursor:pointer; }
  `]
})
export class CartComponent {
  items$  = this.store.select(selectCartItems);
  total$  = this.store.select(selectCartTotal);
  empty$  = this.store.select(selectCartEmpty);

  constructor(private store: Store) {}
  remove(productId: string)                { this.store.dispatch(CartActions.removeItem({ productId })); }
  updateQty(productId: string, qty: number){ this.store.dispatch(CartActions.updateQuantity({ productId, quantity: qty })); }
  clear()                                  { this.store.dispatch(CartActions.clearCart()); }
}