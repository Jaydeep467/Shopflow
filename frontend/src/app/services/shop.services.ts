import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Product, ProductsResponse, Order, User, AuthResponse, AdminStats, ShippingAddress } from '../models/shop.models';

const API = 'http://localhost:3000/api';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(JSON.parse(localStorage.getItem('user') || 'null'));
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {}

  get currentUser(): User | null { return this.currentUserSubject.value; }
  get isLoggedIn(): boolean      { return !!this.currentUser; }
  get isAdmin(): boolean         { return this.currentUser?.role === 'admin'; }
  get token(): string | null     { return localStorage.getItem('accessToken'); }

  register(email: string, password: string, fullName: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API}/auth/register`, { email, password, fullName }).pipe(tap(res => this.storeAuth(res)));
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API}/auth/login`, { email, password }).pipe(tap(res => this.storeAuth(res)));
  }

  logout(): void { localStorage.clear(); this.currentUserSubject.next(null); }

  private storeAuth(res: AuthResponse): void {
    localStorage.setItem('accessToken',  res.accessToken);
    localStorage.setItem('refreshToken', res.refreshToken);
    localStorage.setItem('user',         JSON.stringify(res.user));
    this.currentUserSubject.next(res.user);
  }
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  constructor(private http: HttpClient) {}

  getProducts(filters: Record<string, any> = {}): Observable<ProductsResponse> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params = params.set(k, v.toString());
    });
    return this.http.get<ProductsResponse>(`${API}/products`, { params });
  }

  getProduct(id: string): Observable<Product> { return this.http.get<Product>(`${API}/products/${id}`); }
  getCategories(): Observable<Array<{ id: number; name: string }>> { return this.http.get<any[]>(`${API}/products/categories`); }
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  constructor(private http: HttpClient) {}

  createOrder(items: Array<{ productId: string; quantity: number }>, shippingAddress: ShippingAddress): Observable<Order> {
    return this.http.post<Order>(`${API}/orders`, { items, shippingAddress });
  }

  getMyOrders(): Observable<Order[]> { return this.http.get<Order[]>(`${API}/orders`); }
  getOrder(id: string): Observable<Order> { return this.http.get<Order>(`${API}/orders/${id}`); }
  createPaymentIntent(orderId: string): Observable<{ clientSecret: string }> {
    return this.http.post<{ clientSecret: string }>(`${API}/orders/payment/create-intent`, { orderId });
  }
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  constructor(private http: HttpClient) {}

  getStats(): Observable<AdminStats> { return this.http.get<AdminStats>(`${API}/admin/stats`); }
  getOrders(page = 1, status?: string): Observable<any> {
    let params = new HttpParams().set('page', page.toString());
    if (status) params = params.set('status', status);
    return this.http.get(`${API}/admin/orders`, { params });
  }
  updateOrderStatus(orderId: string, status: string): Observable<Order> {
    return this.http.patch<Order>(`${API}/admin/orders/${orderId}/status`, { status });
  }
}

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private ws:           WebSocket | null = null;
  private stockUpdates  = new BehaviorSubject<Record<string, number>>({});
  stockUpdates$         = this.stockUpdates.asObservable();

  connect(): void {
    this.ws = new WebSocket('ws://localhost:3000/ws');
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === 'inventory_update') {
        this.stockUpdates.next({ ...this.stockUpdates.value, [msg.data.productId]: msg.data.stock });
      }
    };
  }

  disconnect(): void { this.ws?.close(); }
  getStock(productId: string): number | undefined { return this.stockUpdates.value[productId]; }
}