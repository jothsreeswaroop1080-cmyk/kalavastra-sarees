import { Router } from 'express';
import {
  getStorefrontBootstrap,
  getHomepageData,
  submitContactInquiry,
  subscribeNewsletter,
  validateCouponCode,
  getDynamicSitemap,
} from '../controllers/storefrontController.js';
import { listCategories } from '../controllers/categoryController.js';
import { listPublicProducts, getPublicProductBySlug, submitProductReview } from '../controllers/productController.js';
import { previewOrderTotals } from '../controllers/cartWishlistController.js';
import { placeCodOrder, trackOrderPublic } from '../controllers/orderController.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { contactValidator, orderCheckoutValidator, reviewValidator } from '../validators/schemas.js';
import rateLimit from 'express-rate-limit';

const router = Router();

const checkoutLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  message: { success: false, message: 'Too many checkout requests. Please pause briefly.' },
});

router.get('/bootstrap', getStorefrontBootstrap);
router.get('/home', getHomepageData);
router.get('/categories', optionalAuth, listCategories);
router.get('/products', listPublicProducts);
router.get('/products/:slug', getPublicProductBySlug);
router.post('/products/:productId/reviews', authenticate, reviewValidator, validateRequest, submitProductReview);

router.post('/cart/preview', previewOrderTotals);
router.post('/coupons/validate', validateCouponCode);
router.post('/orders/checkout', checkoutLimiter, optionalAuth, orderCheckoutValidator, validateRequest, placeCodOrder);
router.get('/orders/track', optionalAuth, trackOrderPublic);

router.post('/contact', contactValidator, validateRequest, submitContactInquiry);
router.post('/newsletter', subscribeNewsletter);
router.get('/seo/sitemap.xml', getDynamicSitemap);

export default router;
