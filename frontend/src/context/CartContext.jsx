import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const CartContext = createContext(null);

const GUEST_CART_KEY = 'kv_guest_cart';

const EMPTY_CART = {
  items: [],
  subtotal: 0,
  discountAmount: 0,
  couponCode: '',
  shippingCharge: 0,
  taxRatePercent: 5,
  taxAmount: 0,
  totalAmount: 0,
  freeShippingThreshold: 4999,
  itemCount: 0,
};

function readGuestCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState(EMPTY_CART);
  const [wishlist, setWishlist] = useState([]);
  const [cartLoading, setCartLoading] = useState(false);

  const refreshGuestCart = useCallback(async (rawItems, couponCode = '') => {
    if (!rawItems || rawItems.length === 0) {
      setCart(EMPTY_CART);
      return;
    }
    try {
      const { data } = await api.post('/storefront/cart/preview', {
        items: rawItems.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        couponCode,
      });
      const summary = data.summary || EMPTY_CART;
      setCart({
        ...summary,
        itemCount: (summary.items || []).reduce((sum, i) => sum + i.quantity, 0),
      });
    } catch {
      setCart(EMPTY_CART);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    if (isAuthenticated && user?.role === 'customer') {
      setCartLoading(true);
      try {
        const guest = readGuestCart();
        if (guest.length > 0) {
          await api.post('/customer/cart/merge', { items: guest });
          localStorage.removeItem(GUEST_CART_KEY);
        }
        const [cartRes, wishRes] = await Promise.all([
          api.get('/customer/cart'),
          api.get('/customer/wishlist'),
        ]);
        setCart(cartRes.data.cart || EMPTY_CART);
        setWishlist(wishRes.data.products || []);
      } catch {
        setCart(EMPTY_CART);
      } finally {
        setCartLoading(false);
      }
    } else if (!isAuthenticated) {
      setWishlist([]);
      await refreshGuestCart(readGuestCart());
    }
  }, [isAuthenticated, user?.role, refreshGuestCart]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const addItem = async (productId, quantity = 1) => {
    try {
      if (isAuthenticated && user?.role === 'customer') {
        const { data } = await api.post('/customer/cart/items', { productId, quantity });
        setCart(data.cart);
        showToast('Saree added to your shopping bag.', 'success');
      } else {
        const guest = readGuestCart();
        const existing = guest.find((i) => i.productId === productId);
        if (existing) existing.quantity += quantity;
        else guest.push({ productId, quantity });
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(guest));
        await refreshGuestCart(guest, cart.couponCode);
        showToast('Saree added to your shopping bag.', 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const updateItemQuantity = async (productId, quantity) => {
    try {
      if (isAuthenticated && user?.role === 'customer') {
        const { data } = await api.put(`/customer/cart/items/${productId}`, { quantity });
        setCart(data.cart);
      } else {
        let guest = readGuestCart();
        if (quantity <= 0) guest = guest.filter((i) => i.productId !== productId);
        else {
          guest = guest.map((i) => (i.productId === productId ? { ...i, quantity } : i));
        }
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(guest));
        await refreshGuestCart(guest, cart.couponCode);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const removeItem = async (productId) => {
    try {
      if (isAuthenticated && user?.role === 'customer') {
        const { data } = await api.delete(`/customer/cart/items/${productId}`);
        setCart(data.cart);
      } else {
        const guest = readGuestCart().filter((i) => i.productId !== productId);
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(guest));
        await refreshGuestCart(guest, cart.couponCode);
      }
      showToast('Removed from shopping bag.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const applyCoupon = async (code) => {
    if (isAuthenticated && user?.role === 'customer') {
      const { data } = await api.post('/customer/cart/coupon', { code });
      setCart(data.cart);
      showToast(data.message, 'success');
    } else {
      const guest = readGuestCart();
      await refreshGuestCart(guest, code);
      showToast(code ? `Coupon ${code.toUpperCase()} applied.` : 'Coupon removed.', 'success');
    }
  };

  const clearLocalCart = () => {
    localStorage.removeItem(GUEST_CART_KEY);
    setCart(EMPTY_CART);
  };

  const toggleWishlist = async (productId) => {
    if (!isAuthenticated) {
      showToast('Please sign in to save sarees to your wishlist.', 'error');
      return false;
    }
    try {
      const { data } = await api.post(`/customer/wishlist/${productId}`);
      setWishlist(data.products || []);
      showToast(data.message, 'success');
      return data.added;
    } catch (err) {
      showToast(err.message, 'error');
      return false;
    }
  };

  const isInWishlist = (productId) => wishlist.some((p) => p._id === productId);

  return (
    <CartContext.Provider
      value={{
        cart,
        wishlist,
        cartLoading,
        addItem,
        updateItemQuantity,
        removeItem,
        applyCoupon,
        clearLocalCart,
        refreshCart: refreshAll,
        toggleWishlist,
        isInWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
