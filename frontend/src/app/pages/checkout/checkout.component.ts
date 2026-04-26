import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { OrderService } from '../../services/shop.services';
import { CartActions, selectCartItems, selectCartTotal } from '../../store/cart.store';
import { take } from 'rxjs';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="checkout-page">
      <h1>Checkout</h1>
      <div class="checkout-grid">
        <div class="shipping-form">
          <h2>Shipping Address</h2>
          <form [formGroup]="form" (ngSubmit)="placeOrder()">
            <div class="field">
              <label>Full Name</label>
              <input type="text" formControlName="fullName" data-cy="full-name-input" />
              <span class="err" data-cy="full-name-error" *ngIf="form.get('fullName')?.touched && form.get('fullName')?.invalid">Required</span>
            </div>
            <div class="field">
              <label>Address</label>
              <input type="text" formControlName="address" data-cy="address-input" />
            </div>
            <div class="row">
              <div class="field">
                <label>City</label>
                <input type="text" formControlName="city" data-cy="city-input" />
              </div>
              <div class="field">
                <label>State</label>
                <input type="text" formControlName="state" />
              </div>
            </div>
            <div class="row">
              <div class="field">
                <label>ZIP Code</label>
                <input type="text" formControlName="zipCode" data-cy="zip-input" />
              </div>
              <div class="field">
                <label>Country</label>
                <input type="text" formControlName="country" />
              </div>
            </div>
            <p class="error" *ngIf="error">{{error}}</p>
            <p class="success" *ngIf="success">{{success}}</p>
            <button type="submit" class="place-order-btn" data-cy="place-order-btn" [disabled]="loading">
              {{loading ? 'Placing Order...' : 'Place Order — $' + (total$ | async)?.toFixed(2)}}
            </button>
          </form>
        </div>
        <div class="order-summary">
          <h2>Order Summary</h2>
          <div class="summary-item" *ngFor="let item of (items$ | async)">
            <span>{{item.product.name}} x{{item.quantity}}</span>
            <span>\${{(item.product.price * item.quantity).toFixed(2)}}</span>
          </div>
          <div class="summary-total">
            <span>Total</span>
            <span class="total-amount">\${{(total$ | async)?.toFixed(2)}}</span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .checkout-page { max-width:900px; margin:0 auto; }
    h1 { color:#f1f5f9; margin-bottom:24px; }
    .checkout-grid { display:grid; grid-template-columns:1fr 320px; gap:24px; }
    .shipping-form, .order-summary { background:#0f172a; border:1px solid #1e293b; border-radius:12px; padding:24px; }
    h2 { color:#e2e8f0; margin:0 0 20px; font-size:16px; }
    .field { margin-bottom:14px; }
    .field label { display:block; color:#94a3b8; font-size:11px; text-transform:uppercase; letter-spacing:1px; margin-bottom:5px; }
    .field input { width:100%; padding:10px 12px; background:#020817; border:1px solid #1e293b; border-radius:8px; color:#e2e8f0; font-size:14px; box-sizing:border-box; outline:none; }
    .row { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
    .err { color:#f87171; font-size:11px; }
    .error { color:#f87171; font-size:13px; }
    .success { color:#34d399; font-size:13px; }
    .place-order-btn { width:100%; padding:14px; background:#38bdf8; color:#020817; border:none; border-radius:8px; font-weight:700; font-size:15px; cursor:pointer; margin-top:8px; }
    .place-order-btn:disabled { opacity:0.6; cursor:not-allowed; }
    .summary-item { display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid #1e293b; color:#94a3b8; font-size:13px; }
    .summary-total { display:flex; justify-content:space-between; padding:16px 0 0; }
    .summary-total span { color:#e2e8f0; font-weight:600; }
    .total-amount { color:#38bdf8; font-size:18px; }
  `]
})
export class CheckoutComponent {
  form = this.fb.group({
    fullName: ['', Validators.required],
    address:  ['', Validators.required],
    city:     ['', Validators.required],
    state:    ['', Validators.required],
    zipCode:  ['', Validators.required],
    country:  ['US', Validators.required],
  });

  items$   = this.store.select(selectCartItems);
  total$   = this.store.select(selectCartTotal);
  loading  = false;
  error    = '';
  success  = '';

  constructor(private fb: FormBuilder, private store: Store, private orderService: OrderService, private router: Router) {}

  placeOrder() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true; this.error = '';

    this.items$.pipe(take(1)).subscribe(items => {
      const orderItems = items.map(i => ({ productId: i.product.id, quantity: i.quantity }));
      this.orderService.createOrder(orderItems, this.form.value as any).subscribe({
        next: (order) => {
          this.store.dispatch(CartActions.clearCart());
          this.success = `Order #${order.id.slice(0,8)} placed successfully!`;
          this.loading = false;
          setTimeout(() => this.router.navigate(['/orders']), 2000);
        },
        error: (err) => { this.error = err.error?.error || 'Order failed'; this.loading = false; }
      });
    });
  }
}