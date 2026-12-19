import { Router } from 'express';
import {
  getAdminDashboard,
  adminListProducts,
  adminCreateProduct,
  adminUpdateProduct,
  adminArchiveOrDeleteProduct,
  approveProductSubmission,
  rejectProductSubmission,
  adjustProductStock,
  getStockHistory,
  adminListOrders,
  adminUpdateOrder,
  adminListReturns,
  adminProcessReturn,
  adminListCustomers,
  adminGetCustomerDetail,
  adminToggleUserActive,
  adminListInquiries,
  adminUpdateInquiry,
  adminListCoupons,
  adminCreateCoupon,
  adminUpdateCoupon,
  adminDeleteCoupon,
  adminListBanners,
  adminCreateBanner,
  adminUpdateBanner,
  adminDeleteBanner,
  adminListReviews,
  adminToggleReview,
  adminDeleteReview,
  adminGetSettings,
  adminUpdateSettings,
  adminGetReports,
  exportCsvReport,
} from '../controllers/adminController.js';
import {
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { getOrderById } from '../controllers/orderController.js';
import { handleImageUpload } from '../controllers/productController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { uploadProductImages } from '../middleware/upload.js';
import { validateRequest } from '../middleware/validate.js';
import { productSubmissionValidator } from '../validators/schemas.js';

const router = Router();

router.use(authenticate, authorize('admin'));

// Dashboard & Reports
router.get('/dashboard', getAdminDashboard);
router.get('/reports', adminGetReports);
router.get('/reports/export', exportCsvReport);

// Uploads
router.post('/upload', uploadProductImages.array('images', 6), handleImageUpload);

// Categories
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

// Products & Approval Workflow
router.get('/products', adminListProducts);
router.post('/products', productSubmissionValidator, validateRequest, adminCreateProduct);
router.put('/products/:id', adminUpdateProduct);
router.delete('/products/:id', adminArchiveOrDeleteProduct);
router.post('/products/:id/approve', approveProductSubmission);
router.post('/products/:id/reject', rejectProductSubmission);

// Inventory
router.put('/inventory/:id', adjustProductStock);
router.get('/inventory/history', getStockHistory);

// Orders & Returns
router.get('/orders', adminListOrders);
router.get('/orders/:id', getOrderById);
router.put('/orders/:id', adminUpdateOrder);
router.get('/returns', adminListReturns);
router.put('/returns/:id', adminProcessReturn);

// Customers & Inquiries
router.get('/customers', adminListCustomers);
router.get('/customers/:id', adminGetCustomerDetail);
router.put('/customers/:id/toggle-active', adminToggleUserActive);
router.get('/inquiries', adminListInquiries);
router.put('/inquiries/:id', adminUpdateInquiry);

// Coupons
router.get('/coupons', adminListCoupons);
router.post('/coupons', adminCreateCoupon);
router.put('/coupons/:id', adminUpdateCoupon);
router.delete('/coupons/:id', adminDeleteCoupon);

// Banners
router.get('/banners', adminListBanners);
router.post('/banners', adminCreateBanner);
router.put('/banners/:id', adminUpdateBanner);
router.delete('/banners/:id', adminDeleteBanner);

// Reviews
router.get('/reviews', adminListReviews);
router.put('/reviews/:id/toggle', adminToggleReview);
router.delete('/reviews/:id', adminDeleteReview);

// Store Settings
router.get('/settings', adminGetSettings);
router.put('/settings', adminUpdateSettings);

export default router;
