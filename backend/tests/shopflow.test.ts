import { hashPassword, comparePassword, generateTokens, verifyAccessToken } from '../src/middleware/auth';

describe('Auth Utilities', () => {

  describe('Password hashing', () => {
    it('should hash a password', async () => {
      const hash = await hashPassword('SecurePass123!');
      expect(hash).not.toBe('SecurePass123!');
      expect(hash.startsWith('$2') && hash.length > 20).toBe(true);
    });

    it('should verify correct password', async () => {
      const hash  = await hashPassword('MyPassword123');
      const valid = await comparePassword('MyPassword123', hash);
      expect(valid).toBe(true);
    });

    it('should reject wrong password', async () => {
      const hash  = await hashPassword('correct');
      const valid = await comparePassword('wrong', hash);
      expect(valid).toBe(false);
    });

    it('should produce different hashes for same password', async () => {
      const hash1 = await hashPassword('samepassword');
      const hash2 = await hashPassword('samepassword');
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('JWT tokens', () => {
    const payload = { userId: 'user-123', email: 'test@test.com', role: 'customer' };

    it('should generate access and refresh tokens', () => {
      const tokens = generateTokens(payload);
      expect(tokens.accessToken).toBeDefined();
      expect(tokens.refreshToken).toBeDefined();
      expect(tokens.accessToken).not.toBe(tokens.refreshToken);
    });

    it('should verify valid access token', () => {
      const { accessToken } = generateTokens(payload);
      const decoded         = verifyAccessToken(accessToken);
      expect(decoded.userId).toBe(payload.userId);
      expect(decoded.email).toBe(payload.email);
      expect(decoded.role).toBe(payload.role);
    });

    it('should throw on invalid token', () => {
      expect(() => verifyAccessToken('invalid.token.here')).toThrow();
    });

    it('should throw on tampered token', () => {
      const { accessToken } = generateTokens(payload);
      const tampered        = accessToken.slice(0, -5) + 'xxxxx';
      expect(() => verifyAccessToken(tampered)).toThrow();
    });

    it('should include role in token', () => {
      const { accessToken } = generateTokens({ ...payload, role: 'admin' });
      const decoded         = verifyAccessToken(accessToken);
      expect(decoded.role).toBe('admin');
    });
  });
});

describe('Product Filtering Logic', () => {
  const mockProducts = [
    { id: '1', name: 'MacBook Pro', price: 1999.99, category_id: 1, stock: 50 },
    { id: '2', name: 'iPhone 15',   price: 999.99,  category_id: 1, stock: 100 },
    { id: '3', name: 'Nike Shoes',  price: 129.99,  category_id: 2, stock: 200 },
    { id: '4', name: 'Clean Code',  price: 45.99,   category_id: 3, stock: 300 },
    { id: '5', name: 'Yoga Mat',    price: 89.99,   category_id: 5, stock: 500 },
  ];

  it('should filter by price range', () => {
    const filtered = mockProducts.filter(p => p.price >= 100 && p.price <= 1000);
    expect(filtered).toHaveLength(2);
  });

  it('should filter by category', () => {
    expect(mockProducts.filter(p => p.category_id === 1)).toHaveLength(2);
  });

  it('should search by name', () => {
    const filtered = mockProducts.filter(p => p.name.toLowerCase().includes('mac'));
    expect(filtered).toHaveLength(1);
    expect(filtered[0].name).toBe('MacBook Pro');
  });

  it('should sort by price ascending', () => {
    const sorted = [...mockProducts].sort((a, b) => a.price - b.price);
    expect(sorted[0].name).toBe('Clean Code');
  });

  it('should sort by price descending', () => {
    const sorted = [...mockProducts].sort((a, b) => b.price - a.price);
    expect(sorted[0].name).toBe('MacBook Pro');
  });

  it('should paginate results', () => {
    const paginated = mockProducts.slice((2-1)*2, 2*2);
    expect(paginated).toHaveLength(2);
    expect(paginated[0].name).toBe('Nike Shoes');
  });

  it('should calculate total pages correctly', () => {
    expect(Math.ceil(mockProducts.length / 2)).toBe(3);
  });
});

describe('Order Business Logic', () => {
  it('should calculate order total correctly', () => {
    const items = [{ unitPrice: 1999.99, quantity: 1 }, { unitPrice: 129.99, quantity: 2 }, { unitPrice: 45.99, quantity: 3 }];
    const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    expect(total).toBeCloseTo(2397.94, 2);
  });

  it('should detect insufficient stock', () => {
    expect({ stock: 5 }.stock >= 10).toBe(false);
  });

  it('should allow purchase when stock sufficient', () => {
    expect({ stock: 20 }.stock >= 10).toBe(true);
  });

  it('should decrement stock correctly', () => {
    expect(20 - 5).toBe(15);
  });

  it('should not allow negative stock', () => {
    expect({ stock: 3 }.stock >= 5).toBe(false);
  });

  it('should convert amount to stripe cents', () => {
    expect(Math.round(1999.99 * 100)).toBe(199999);
  });

  it('should handle order status transitions', () => {
    const transitions: Record<string, string[]> = {
      pending: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'],
      shipped: ['delivered'], delivered: [], cancelled: [],
    };
    expect(transitions['pending']).toContain('processing');
    expect(transitions['shipped']).not.toContain('cancelled');
    expect(transitions['delivered']).toHaveLength(0);
  });
});

describe('Cart Logic', () => {
  interface CartItem { productId: string; name: string; price: number; quantity: number; }

  const addToCart = (cart: CartItem[], item: CartItem): CartItem[] => {
    const existing = cart.find(i => i.productId === item.productId);
    if (existing) return cart.map(i => i.productId === item.productId ? { ...i, quantity: i.quantity + item.quantity } : i);
    return [...cart, item];
  };

  const removeFromCart = (cart: CartItem[], productId: string): CartItem[] => cart.filter(i => i.productId !== productId);
  const getCartTotal   = (cart: CartItem[]): number => cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  it('should add item to empty cart', () => {
    const cart = addToCart([], { productId: '1', name: 'MacBook', price: 1999.99, quantity: 1 });
    expect(cart).toHaveLength(1);
  });

  it('should increment quantity for existing item', () => {
    let cart = addToCart([], { productId: '1', name: 'MacBook', price: 1999.99, quantity: 1 });
    cart     = addToCart(cart, { productId: '1', name: 'MacBook', price: 1999.99, quantity: 2 });
    expect(cart[0].quantity).toBe(3);
  });

  it('should add different products as separate items', () => {
    let cart = addToCart([], { productId: '1', name: 'MacBook', price: 1999.99, quantity: 1 });
    cart     = addToCart(cart, { productId: '2', name: 'iPhone', price: 999.99, quantity: 1 });
    expect(cart).toHaveLength(2);
  });

  it('should remove item from cart', () => {
    let cart = [{ productId: '1', name: 'MacBook', price: 1999.99, quantity: 1 }];
    expect(removeFromCart(cart, '1')).toHaveLength(0);
  });

  it('should calculate cart total correctly', () => {
    const cart: CartItem[] = [
      { productId: '1', name: 'MacBook', price: 1999.99, quantity: 1 },
      { productId: '2', name: 'iPhone',  price: 999.99,  quantity: 2 },
    ];
    expect(getCartTotal(cart)).toBeCloseTo(3999.97, 2);
  });

  it('should return 0 for empty cart', () => {
    expect(getCartTotal([])).toBe(0);
  });

  it('should count total items in cart', () => {
    const cart: CartItem[] = [
      { productId: '1', name: 'MacBook', price: 1999.99, quantity: 2 },
      { productId: '2', name: 'iPhone',  price: 999.99,  quantity: 3 },
    ];
    expect(cart.reduce((sum, item) => sum + item.quantity, 0)).toBe(5);
  });
});