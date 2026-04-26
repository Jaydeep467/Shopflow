describe('ShopFlow E2E Tests', () => {

  describe('Product Catalog', () => {
    beforeEach(() => {
      cy.intercept('GET', '/api/products*', { statusCode: 200, body: {
        products: [
          { id: '1', name: 'MacBook Pro', price: 1999.99, stock: 50, category_name: 'Electronics', image_url: 'https://picsum.photos/400/300' },
          { id: '2', name: 'iPhone 15',   price: 999.99,  stock: 10, category_name: 'Electronics', image_url: 'https://picsum.photos/400/300' },
          { id: '3', name: 'Nike Shoes',  price: 129.99,  stock: 0,  category_name: 'Clothing',    image_url: 'https://picsum.photos/400/300' },
        ], total: 3, page: 1, totalPages: 1, fromCache: false,
      }}).as('getProducts');
      cy.intercept('GET', '/api/products/categories', { statusCode: 200, body: [{ id: 1, name: 'Electronics' }, { id: 2, name: 'Clothing' }] }).as('getCategories');
      cy.visit('/');
    });

    it('displays product catalog on homepage', () => {
      cy.wait('@getProducts');
      cy.get('[data-cy=product-card]').should('have.length', 3);
    });

    it('shows product name and price', () => {
      cy.wait('@getProducts');
      cy.get('[data-cy=product-card]').first().within(() => {
        cy.get('[data-cy=product-name]').should('contain', 'MacBook Pro');
        cy.get('[data-cy=product-price]').should('contain', '1999.99');
      });
    });

    it('shows out of stock badge for zero stock products', () => {
      cy.wait('@getProducts');
      cy.get('[data-cy=out-of-stock-badge]').should('exist');
    });

    it('filters products by category', () => {
      cy.wait('@getCategories');
      cy.get('[data-cy=category-filter]').select('Electronics');
      cy.wait('@getProducts');
      cy.get('[data-cy=product-card]').should('exist');
    });

    it('searches products by name', () => {
      cy.get('[data-cy=search-input]').type('MacBook');
      cy.wait('@getProducts');
    });
  });

  describe('Shopping Cart', () => {
    beforeEach(() => {
      cy.intercept('GET', '/api/products*', { statusCode: 200, body: {
        products: [{ id: '1', name: 'MacBook Pro', price: 1999.99, stock: 50, category_name: 'Electronics', image_url: 'https://picsum.photos/400/300' }],
        total: 1, page: 1, totalPages: 1, fromCache: false,
      }}).as('getProducts');
      cy.visit('/');
    });

    it('adds product to cart', () => {
      cy.wait('@getProducts');
      cy.get('[data-cy=add-to-cart-btn]').first().click();
      cy.get('[data-cy=cart-count]').should('contain', '1');
    });

    it('shows cart total', () => {
      cy.wait('@getProducts');
      cy.get('[data-cy=add-to-cart-btn]').first().click();
      cy.get('[data-cy=cart-icon]').click();
      cy.get('[data-cy=cart-total]').should('contain', '1999.99');
    });

    it('removes item from cart', () => {
      cy.wait('@getProducts');
      cy.get('[data-cy=add-to-cart-btn]').first().click();
      cy.get('[data-cy=cart-icon]').click();
      cy.get('[data-cy=remove-item-btn]').first().click();
      cy.get('[data-cy=cart-empty-message]').should('exist');
    });
  });

  describe('Authentication', () => {
    it('shows login form', () => {
      cy.visit('/login');
      cy.get('[data-cy=email-input]').should('exist');
      cy.get('[data-cy=password-input]').should('exist');
      cy.get('[data-cy=login-btn]').should('exist');
    });

    it('shows validation errors for empty form', () => {
      cy.visit('/login');
      cy.get('[data-cy=login-btn]').click();
      cy.get('[data-cy=email-error]').should('exist');
    });

    it('shows error for invalid credentials', () => {
      cy.intercept('POST', '/api/auth/login', { statusCode: 401, body: { error: 'Invalid credentials' } }).as('loginFail');
      cy.visit('/login');
      cy.get('[data-cy=email-input]').type('wrong@test.com');
      cy.get('[data-cy=password-input]').type('wrongpassword');
      cy.get('[data-cy=login-btn]').click();
      cy.wait('@loginFail');
      cy.get('[data-cy=error-message]').should('contain', 'Invalid credentials');
    });

    it('redirects to home on successful login', () => {
      cy.intercept('POST', '/api/auth/login', { statusCode: 200, body: {
        user: { id: '1', email: 'test@test.com', full_name: 'Test User', role: 'customer' },
        accessToken: 'mock-token', refreshToken: 'mock-refresh',
      }}).as('loginSuccess');
      cy.visit('/login');
      cy.get('[data-cy=email-input]').type('test@test.com');
      cy.get('[data-cy=password-input]').type('password123');
      cy.get('[data-cy=login-btn]').click();
      cy.wait('@loginSuccess');
      cy.url().should('eq', Cypress.config().baseUrl + '/');
    });

    it('protects checkout route for unauthenticated users', () => {
      cy.visit('/checkout');
      cy.url().should('include', '/login');
    });
  });

  describe('Checkout Flow', () => {
    beforeEach(() => {
      cy.window().then(win => {
        win.localStorage.setItem('accessToken', 'mock-token');
        win.localStorage.setItem('user', JSON.stringify({ id: '1', email: 'test@test.com', full_name: 'Test User', role: 'customer' }));
      });
    });

    it('shows checkout form with required fields', () => {
      cy.visit('/checkout');
      cy.get('[data-cy=full-name-input]').should('exist');
      cy.get('[data-cy=address-input]').should('exist');
      cy.get('[data-cy=city-input]').should('exist');
      cy.get('[data-cy=zip-input]').should('exist');
    });

    it('validates required checkout fields', () => {
      cy.visit('/checkout');
      cy.get('[data-cy=place-order-btn]').click();
      cy.get('[data-cy=full-name-error]').should('exist');
    });
  });

  describe('Admin Dashboard', () => {
    beforeEach(() => {
      cy.window().then(win => {
        win.localStorage.setItem('accessToken', 'mock-admin-token');
        win.localStorage.setItem('user', JSON.stringify({ id: '1', email: 'admin@test.com', full_name: 'Admin', role: 'admin' }));
      });
      cy.intercept('GET', '/api/admin/stats', { statusCode: 200, body: {
        revenue: { total_revenue: '25000.00', total_orders: '50', avg_order_value: '500.00' },
        ordersByStatus: [{ status: 'delivered', count: '30' }],
        totalUsers: 100,
        topProducts: [{ name: 'MacBook Pro', units_sold: '20', revenue: '39998.00' }],
      }}).as('getStats');
    });

    it('shows admin stats', () => {
      cy.visit('/admin');
      cy.wait('@getStats');
      cy.get('[data-cy=total-revenue]').should('contain', '25000');
      cy.get('[data-cy=total-orders]').should('contain', '50');
      cy.get('[data-cy=total-users]').should('contain', '100');
    });

    it('blocks non-admin access to admin dashboard', () => {
      cy.window().then(win => {
        win.localStorage.setItem('user', JSON.stringify({ id: '2', email: 'user@test.com', full_name: 'User', role: 'customer' }));
      });
      cy.visit('/admin');
      cy.url().should('not.include', '/admin');
    });
  });
});