import { Routes } from '@angular/router';
import { authGuard, adminGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '',        loadComponent: () => import('./pages/home/home.component').then(m => m.HomeComponent) },
  { path: 'login',   loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent) },
  { path: 'register',loadComponent: () => import('./pages/register/register.component').then(m => m.RegisterComponent) },
  { path: 'cart',    loadComponent: () => import('./pages/cart/cart.component').then(m => m.CartComponent), canActivate: [authGuard] },
  { path: 'checkout',loadComponent: () => import('./pages/checkout/checkout.component').then(m => m.CheckoutComponent), canActivate: [authGuard] },
  { path: 'orders',  loadComponent: () => import('./pages/orders/orders.component').then(m => m.OrdersComponent), canActivate: [authGuard] },
  { path: 'admin',   loadComponent: () => import('./pages/admin/admin.component').then(m => m.AdminComponent), canActivate: [authGuard, adminGuard] },
  { path: '**',      redirectTo: '' },
];