import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { cartApi, wishlistApi } from '../services/api';
import type { Cart, Product } from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { getErrorMessage } from '../utils/format';

interface CartContextValue {
  cart: Cart | null;
  wishlist: Product[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addToCart: (productId: number, quantity?: number, openDrawer?: boolean) => Promise<boolean>;
  updateQty: (itemId: number, quantity: number) => Promise<void>;
  removeItem: (itemId: number) => Promise<void>;
  toggleWishlist: (productId: number) => Promise<boolean>;
  isWishlisted: (productId: number) => boolean;
  clearLocalCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState<Cart | null>(null);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(null);
      return;
    }
    try {
      setCart(await cartApi.get());
    } catch {
      /* ignore transient */
    }
  }, [isAuthenticated]);

  const refreshWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlist([]);
      return;
    }
    try {
      setWishlist(await wishlistApi.list());
    } catch {
      /* ignore transient */
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCart();
    refreshWishlist();
  }, [refreshCart, refreshWishlist]);

  const addToCart = async (productId: number, quantity = 1, openDrawer = true) => {
    if (!isAuthenticated) {
      showToast('Please sign in to add items to your cart', 'info');
      return false;
    }
    try {
      const updated = await cartApi.add(productId, quantity);
      setCart(updated);
      showToast('Added to cart!', 'success');
      if (openDrawer) setDrawerOpen(true);
      return true;
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
      return false;
    }
  };

  const updateQty = async (itemId: number, quantity: number) => {
    try {
      setCart(await cartApi.updateQty(itemId, quantity));
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const removeItem = async (itemId: number) => {
    try {
      setCart(await cartApi.remove(itemId));
      showToast('Removed from cart', 'info');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const toggleWishlist = async (productId: number) => {
    if (!isAuthenticated) {
      showToast('Please sign in to save items to your wishlist', 'info');
      return false;
    }
    try {
      const wasIn = wishlist.some((p) => p.id === productId);
      const updated = await wishlistApi.toggle(productId);
      setWishlist(updated);
      showToast(wasIn ? 'Removed from wishlist' : 'Saved to wishlist', 'success');
      return !wasIn;
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
      return false;
    }
  };

  const isWishlisted = (productId: number) => wishlist.some((p) => p.id === productId);
  const clearLocalCart = () => setCart((prev) => (prev ? { ...prev, items: [], totalItems: 0, subtotal: 0, totalMrp: 0, totalSavings: 0, shippingFee: 0, estimatedTax: 0, grandTotal: 0 } : null));

  return (
    <CartContext.Provider
      value={{
        cart,
        wishlist,
        drawerOpen,
        setDrawerOpen,
        refreshCart,
        refreshWishlist,
        addToCart,
        updateQty,
        removeItem,
        toggleWishlist,
        isWishlisted,
        clearLocalCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
