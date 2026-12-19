import { Router } from 'express';
import {
  getUploaderDashboard,
  listUploaderProducts,
  getUploaderProductById,
  createUploaderProduct,
  updateUploaderProduct,
} from '../controllers/uploaderController.js';
import { handleImageUpload } from '../controllers/productController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { uploadProductImages } from '../middleware/upload.js';
import { validateRequest } from '../middleware/validate.js';
import { productSubmissionValidator } from '../validators/schemas.js';

const router = Router();

router.use(authenticate, authorize('uploader', 'admin'));

router.get('/dashboard', getUploaderDashboard);
router.get('/products', listUploaderProducts);
router.get('/products/:id', getUploaderProductById);
router.post('/products', productSubmissionValidator, validateRequest, createUploaderProduct);
router.put('/products/:id', updateUploaderProduct);
router.post('/upload', uploadProductImages.array('images', 6), handleImageUpload);

export default router;
