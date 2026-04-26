export interface Product {
  id: string; name: string; description: string;
  price: number; stock: number; category_id: number;
  category_name: string; image_url: string; is_active: boolean;
}

export interface CartItem { product: Product; quantity: number; }

export interface Order {
  id: string; user_id: string; status: OrderStatus;
  total_amount: number; items: OrderItem[];
  shipping_address: ShippingAddress; created_at: string;
}

export interface OrderItem {
  id: number; product_id: string; name: string;
  quantity: number; unit_price: number; image_url: string;
}

export type OrderStatus = 'pending' | 'payment_pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface ShippingAddress {
  fullName: string; address: string; city: string;
  state: string; zipCode: string; country: string;
}

export interface User {
  id: string; email: string; full_name: string;
  role: 'customer' | 'admin'; created_at: string;
}

export interface AuthResponse {
  user: User; accessToken: string; refreshToken: string;
}

export interface ProductsResponse {
  products: Product[]; total: number;
  page: number; totalPages: number; fromCache: boolean;
}

export interface AdminStats {
  revenue: { total_revenue: string; total_orders: string; avg_order_value: string; };
  ordersByStatus: Array<{ status: string; count: string }>;
  totalUsers: number;
  topProducts: Array<{ name: string; units_sold: string; revenue: string }>;
}