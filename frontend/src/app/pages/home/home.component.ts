import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { ProductService } from '../../services/shop.services';
import { CartActions } from '../../store/cart.store';
import { Product, ProductsResponse } from '../../models/shop.models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="home">
      <!-- Filters -->
      <div class="filters">
        <input [(ngModel)]="search" (ngModelChange)="onSearch()" placeholder="Search products..." class="search-input" data-cy="search-input" />
        <select [(ngModel)]="selectedCategory" (ngModelChange)="loadProducts()" class="filter-select" data-cy="category-filter">
          <option value="">All Categories</option>
          <option *ngFor="let cat of categories" [value]="cat.id">{{cat.name}}</option>
        </select>
        <select [(ngModel)]="sortBy" (ngModelChange)="loadProducts()" class="filter-select">
          <option value="created_at">Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      <!-- Stats bar -->
      <div class="stats-bar" *ngIf="response">
        <span>{{response.total}} products</span>
        <span *ngIf="response.fromCache" class="cache-badge">⚡ Cached</span>
      </div>

      <!-- Loading -->
      <div class="loading" *ngIf="loading">Loading products...</div>

      <!-- Product Grid -->
      <div class="product-grid" *ngIf="!loading">
        <div class="product-card" *ngFor="let product of products" data-cy="product-card">
          <img [src]="product.image_url" [alt]="product.name" class="product-img" />
          <div class="product-info">
            <span class="category-badge">{{product.category_name}}</span>
            <h3 class="product-name" data-cy="product-name">{{product.name}}</h3>
            <p class="product-desc">{{product.description}}</p>
            <div class="product-footer">
              <span class="product-price" data-cy="product-price">\${{product.price}}</span>
              <span class="stock-info" [class.low-stock]="product.stock <= 5" [class.out-of-stock]="product.stock === 0">
                <span *ngIf="product.stock === 0" data-cy="out-of-stock-badge">Out of Stock</span>
                <span *ngIf="product.stock > 0 && product.stock <= 5">Only {{product.stock}} left!</span>
                <span *ngIf="product.stock > 5">In Stock</span>
              </span>
            </div>
            <button
              class="add-to-cart-btn"
              data-cy="add-to-cart-btn"
              [disabled]="product.stock === 0"
              (click)="addToCart(product)">
              {{product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}}
            </button>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <div class="pagination" *ngIf="response && response.totalPages > 1">
        <button [disabled]="page === 1" (click)="changePage(page - 1)">← Prev</button>
        <span>Page {{page}} of {{response.totalPages}}</span>
        <button [disabled]="page === response.totalPages" (click)="changePage(page + 1)">Next →</button>
      </div>
    </div>
  `,
  styles: [`
    .home { padding: 0; }
    .filters { display:flex; gap:12px; margin-bottom:20px; flex-wrap:wrap; }
    .search-input { flex:1; min-width:200px; padding:10px 14px; background:#0f172a; border:1px solid #1e293b; border-radius:8px; color:#e2e8f0; font-size:14px; outline:none; }
    .filter-select { padding:10px 14px; background:#0f172a; border:1px solid #1e293b; border-radius:8px; color:#e2e8f0; font-size:14px; cursor:pointer; }
    .stats-bar { display:flex; align-items:center; gap:12px; margin-bottom:16px; color:#64748b; font-size:13px; }
    .cache-badge { background:#1e293b; color:#38bdf8; padding:2px 8px; border-radius:4px; font-size:11px; }
    .loading { text-align:center; padding:60px; color:#64748b; }
    .product-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:20px; }
    .product-card { background:#0f172a; border:1px solid #1e293b; border-radius:12px; overflow:hidden; transition:border-color 0.2s; }
    .product-card:hover { border-color:#334155; }
    .product-img { width:100%; height:180px; object-fit:cover; }
    .product-info { padding:16px; }
    .category-badge { background:#1e293b; color:#64748b; padding:2px 8px; border-radius:4px; font-size:11px; }
    .product-name { color:#f1f5f9; font-size:15px; font-weight:600; margin:8px 0 4px; }
    .product-desc { color:#64748b; font-size:12px; margin:0 0 12px; line-height:1.5; }
    .product-footer { display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; }
    .product-price { color:#38bdf8; font-size:18px; font-weight:700; }
    .stock-info { font-size:11px; color:#34d399; }
    .low-stock { color:#fbbf24 !important; }
    .out-of-stock { color:#f87171 !important; }
    .add-to-cart-btn { width:100%; padding:10px; background:#38bdf8; color:#020817; border:none; border-radius:8px; font-weight:600; cursor:pointer; font-size:13px; transition:opacity 0.2s; }
    .add-to-cart-btn:disabled { background:#1e293b; color:#475569; cursor:not-allowed; }
    .pagination { display:flex; justify-content:center; align-items:center; gap:16px; margin-top:32px; }
    .pagination button { padding:8px 16px; background:#0f172a; border:1px solid #1e293b; border-radius:8px; color:#94a3b8; cursor:pointer; }
    .pagination button:disabled { opacity:0.4; cursor:not-allowed; }
    .pagination span { color:#94a3b8; }
  `]
})
export class HomeComponent implements OnInit {
  products:         Product[]          = [];
  categories:       any[]              = [];
  response:         ProductsResponse | null = null;
  loading           = true;
  search            = '';
  selectedCategory  = '';
  sortBy            = 'created_at';
  page              = 1;
  private searchTimeout: any;

  constructor(private productService: ProductService, private store: Store) {}

  ngOnInit() {
    this.loadProducts();
    this.productService.getCategories().subscribe(cats => this.categories = cats);
  }

  loadProducts() {
    this.loading = true;
    const [sortField, sortOrder] = this.sortBy === 'price_asc' ? ['price', 'ASC'] :
                                   this.sortBy === 'price_desc' ? ['price', 'DESC'] :
                                   ['created_at', 'DESC'];
    this.productService.getProducts({
      search:    this.search,
      category:  this.selectedCategory,
      sortBy:    sortField,
      sortOrder: sortOrder,
      page:      this.page,
      limit:     12,
    }).subscribe(res => {
      this.response  = res;
      this.products  = res.products;
      this.loading   = false;
    });
  }

  onSearch() {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => { this.page = 1; this.loadProducts(); }, 400);
  }

  changePage(p: number) { this.page = p; this.loadProducts(); }

  addToCart(product: Product) {
    this.store.dispatch(CartActions.addItem({ product, quantity: 1 }));
  }
}