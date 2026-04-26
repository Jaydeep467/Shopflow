import { createAction, createReducer, createSelector, on, props } from '@ngrx/store';
import { CartItem, Product } from '../models/shop.models';

export const CartActions = {
  addItem:        createAction('[Cart] Add Item',        props<{ product: Product; quantity: number }>()),
  removeItem:     createAction('[Cart] Remove Item',     props<{ productId: string }>()),
  updateQuantity: createAction('[Cart] Update Quantity', props<{ productId: string; quantity: number }>()),
  clearCart:      createAction('[Cart] Clear'),
};

export interface CartState { items: CartItem[]; }
const initialState: CartState = { items: [] };

export const cartReducer = createReducer(
  initialState,
  on(CartActions.addItem, (state, { product, quantity }) => {
    const existing = state.items.find(i => i.product.id === product.id);
    if (existing) {
      return { ...state, items: state.items.map(i => i.product.id === product.id ? { ...i, quantity: i.quantity + quantity } : i) };
    }
    return { ...state, items: [...state.items, { product, quantity }] };
  }),
  on(CartActions.removeItem, (state, { productId }) => ({
    ...state, items: state.items.filter(i => i.product.id !== productId),
  })),
  on(CartActions.updateQuantity, (state, { productId, quantity }) => ({
    ...state,
    items: quantity <= 0
      ? state.items.filter(i => i.product.id !== productId)
      : state.items.map(i => i.product.id === productId ? { ...i, quantity } : i),
  })),
  on(CartActions.clearCart, () => initialState),
);

export const selectCartState = (state: any) => state.cart as CartState;
export const selectCartItems = createSelector(selectCartState, s => s.items);
export const selectCartCount = createSelector(selectCartItems, items => items.reduce((sum, i) => sum + i.quantity, 0));
export const selectCartTotal = createSelector(selectCartItems, items => items.reduce((sum, i) => sum + i.product.price * i.quantity, 0));
export const selectCartEmpty = createSelector(selectCartItems, items => items.length === 0);