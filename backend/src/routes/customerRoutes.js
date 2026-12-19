import { Router } from 'express';
import {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  mergeGuestCart,
  applyCartCoupon,
  getWishlist,
  toggleWishlist,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
} from '../controllers/cartWishlistController.js';
import {
  getMyOrders,
  getOrderById,
  requestOrderCancellation,
  requestOrderReturn,
} from '../controllers/orderController.js';
import { authenticate } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { addressValidator } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

// Shopping cart
router.get('/cart', getCart);
router.post('/cart/items', addToCart);
router.put('/cart/items/:productId', updateCartItem);
router.delete('/cart/items/:productId', removeCartItem);
router.post('/cart/merge', mergeGuestCart);
router.post('/cart/coupon', applyCartCoupon);

// Wishlist
router.get('/wishlist', getWishlist);
router.post('/wishlist/:productId', toggleWishlist);

// Addresses
router.get('/addresses', listAddresses);
router.post('/addresses', addressValidator, validateRequest, createAddress);
router.put('/addresses/:id', addressValidator, validateRequest, updateAddress);
router.delete('/addresses/:id', deleteAddress);

// Customer Orders, Cancellation & Returns
router.get('/orders', getMyOrders);
router.get('/orders/:id', getOrderById);
router.post('/orders/:id/cancel-request', requestOrderCancellation);
router.post('/orders/:id/return-request', requestOrderReturn);

export default router;
