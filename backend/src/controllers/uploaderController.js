import { Product } from '../models/Product.js';
import { StockHistory } from '../models/StockHistory.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { User } from '../models/User.js';
import { createSlug } from '../utils/helpers.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logActivity, createNotification } from '../services/activityService.js';
import { resolveProductSku } from '../services/skuService.js';

async function uniqueProductSlug(name, excludeId = null) {
  const base = createSlug(name) || `saree-${Date.now()}`;
  let candidate = base;
  let counter = 1;
  while (true) {
    const existing = await Product.findOne({
      slug: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    });
    if (!existing) return candidate;
    counter += 1;
    candidate = `${base}-${counter}`;
  }
}

export const getUploaderDashboard = asyncHandler(async (req, res) => {
  const uploaderId = req.user._id;

  const [counts, recentSubmissions, recentActivity] = await Promise.all([
    Product.aggregate([
      { $match: { submittedBy: uploaderId, isArchived: false } },
      { $group: { _id: '$approvalStatus', count: { $sum: 1 } } },
    ]),
    Product.find({ submittedBy: uploaderId, isArchived: false })
      .populate('category', 'name slug')
      .sort({ updatedAt: -1 })
      .limit(8),
    ActivityLog.find({ actor: uploaderId }).sort({ createdAt: -1 }).limit(10),
  ]);

  const map = Object.fromEntries(counts.map((c) => [c._id, c.count]));
  const stats = {
    total: (map.draft || 0) + (map.pending_approval || 0) + (map.approved || 0) + (map.rejected || 0),
    draft: map.draft || 0,
    pending_approval: map.pending_approval || 0,
    approved: map.approved || 0,
    rejected: map.rejected || 0,
  };

  res.json({
    success: true,
    stats,
    permissions: req.user.permissions,
    recentSubmissions,
    recentActivity,
  });
});

export const listUploaderProducts = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = { submittedBy: req.user._id, isArchived: false };

  if (status && ['draft', 'pending_approval', 'approved', 'rejected'].includes(status)) {
    filter.approvalStatus = status;
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { sku: regex }, { fabric: regex }];
  }

  const products = await Product.find(filter)
    .populate('category', 'name slug')
    .sort({ updatedAt: -1 });

  res.json({ success: true, products });
});

export const getUploaderProductById = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    _id: req.params.id,
    submittedBy: req.user._id,
  }).populate('category', 'name slug');

  if (!product) {
    throw new AppError('Product submission not found.', 404);
  }
  res.json({ success: true, product });
});

export const createUploaderProduct = asyncHandler(async (req, res) => {
  const {
    name,
    sku,
    description,
    shortDescription,
    images,
    category,
    subcategory,
    originalPrice,
    sellingPrice,
    fabric,
    color,
    design,
    occasion,
    sareeLength,
    blousePiece,
    careInstructions,
    stock,
    submitAction = 'draft',
  } = req.body;

  const canSetStock = req.user.permissions?.canSetStock !== false;
  const initialStock = canSetStock ? Math.max(0, Number(stock) || 0) : 0;

  // Uploaders cannot publish directly unless explicitly authorized by an administrator
  const wantsSubmit = submitAction === 'submit';
  const canAutoPublish = Boolean(req.user.permissions?.canPublishDirectly);

  let approvalStatus = 'draft';
  let isPublished = false;
  if (wantsSubmit) {
    approvalStatus = canAutoPublish ? 'approved' : 'pending_approval';
    isPublished = canAutoPublish;
  }

  const slug = await uniqueProductSlug(name);
  const assignedSku = await resolveProductSku(sku, category);

  const normalizedImages =
    Array.isArray(images) && images.length > 0
      ? images.map((img, i) => ({
          url: typeof img === 'string' ? img : img.url,
          alt: (typeof img === 'object' && img.alt) || `${name} saree view ${i + 1}`,
          isPrimary: i === 0,
        }))
      : [{ url: '/images/sarees/banarasi-crimson.jpg', alt: name, isPrimary: true }];

  const product = await Product.create({
    name: name.trim(),
    slug,
    sku: assignedSku,
    description: description.trim(),
    shortDescription: (shortDescription || '').trim(),
    images: normalizedImages,
    category,
    subcategory: (subcategory || '').trim(),
    originalPrice: Number(originalPrice),
    sellingPrice: Number(sellingPrice),
    fabric: fabric.trim(),
    color: color.trim(),
    design: (design || '').trim(),
    occasion: occasion.trim(),
    sareeLength: sareeLength || undefined,
    blousePiece: blousePiece || undefined,
    careInstructions: careInstructions || undefined,
    stock: initialStock,
    approvalStatus,
    isPublished,
    submittedBy: req.user._id,
  });

  if (initialStock > 0) {
    await StockHistory.create({
      product: product._id,
      previousStock: 0,
      change: initialStock,
      newStock: initialStock,
      reason: 'uploader_submission',
      note: 'Initial stock entered on uploader submission',
      performedBy: req.user._id,
    });
  }

  await logActivity({
    actor: req.user,
    action: wantsSubmit ? 'product_submitted' : 'product_draft_created',
    entityType: 'Product',
    entityId: product._id,
    summary: wantsSubmit
      ? `Submitted "${product.name}" (${product.sku}) for Admin approval`
      : `Saved draft "${product.name}" (${product.sku})`,
  });

  if (approvalStatus === 'pending_approval') {
    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        createNotification({
          userId: admin._id,
          title: 'New Saree Pending Approval',
          message: `${req.user.name} submitted "${product.name}" (${product.sku}) for review.`,
          type: 'product',
          link: '/admin/approvals',
        })
      )
    );
  }

  res.status(201).json({
    success: true,
    message:
      approvalStatus === 'pending_approval'
        ? `Product submitted for Admin approval (SKU: ${product.sku}).`
        : `Product saved as draft (SKU: ${product.sku}).`,
    product,
  });
});

export const updateUploaderProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    _id: req.params.id,
    submittedBy: req.user._id,
    isArchived: false,
  });

  if (!product) {
    throw new AppError('Product submission not found or not owned by your account.', 404);
  }

  if (product.approvalStatus === 'approved' && product.isPublished) {
    throw new AppError(
      'Published products cannot be modified directly by an uploader. Contact an Administrator.',
      403
    );
  }

  const editableFields = [
    'name',
    'description',
    'shortDescription',
    'category',
    'subcategory',
    'originalPrice',
    'sellingPrice',
    'fabric',
    'color',
    'design',
    'occasion',
    'sareeLength',
    'blousePiece',
    'careInstructions',
  ];

  for (const field of editableFields) {
    if (req.body[field] !== undefined) {
      product[field] =
        field === 'originalPrice' || field === 'sellingPrice'
          ? Number(req.body[field])
          : req.body[field];
    }
  }

  if (req.body.sku !== undefined) {
    const trimmedSku = String(req.body.sku || '').trim();
    if (!trimmedSku) {
      product.sku = product.sku || (await resolveProductSku('', product.category, product._id));
    } else if (trimmedSku.toUpperCase() !== product.sku) {
      product.sku = await resolveProductSku(trimmedSku, product.category, product._id);
    }
  }

  if (req.body.name) {
    product.slug = await uniqueProductSlug(req.body.name, product._id);
  }

  if (Array.isArray(req.body.images) && req.body.images.length > 0) {
    product.images = req.body.images.map((img, i) => ({
      url: typeof img === 'string' ? img : img.url,
      alt: (typeof img === 'object' && img.alt) || `${product.name} view ${i + 1}`,
      isPrimary: i === 0,
    }));
  }

  if (req.body.stock !== undefined && req.user.permissions?.canSetStock !== false) {
    const newStock = Math.max(0, Number(req.body.stock) || 0);
    if (newStock !== product.stock) {
      const prev = product.stock;
      product.stock = newStock;
      await StockHistory.create({
        product: product._id,
        previousStock: prev,
        change: newStock - prev,
        newStock,
        reason: 'uploader_submission',
        note: 'Stock updated by uploader prior to approval',
        performedBy: req.user._id,
      });
    }
  }

  const wasRejected = product.approvalStatus === 'rejected';
  if (req.body.submitAction === 'submit') {
    product.approvalStatus = 'pending_approval';
    product.rejectionReason = '';
    product.isPublished = false;
  } else if (req.body.submitAction === 'draft') {
    product.approvalStatus = 'draft';
    product.isPublished = false;
  }

  await product.save();

  await logActivity({
    actor: req.user,
    action: wasRejected && product.approvalStatus === 'pending_approval'
      ? 'product_resubmitted'
      : 'product_submission_updated',
    entityType: 'Product',
    entityId: product._id,
    summary:
      wasRejected && product.approvalStatus === 'pending_approval'
        ? `Corrected and resubmitted "${product.name}" (${product.sku}) for approval`
        : `Updated submission "${product.name}" (${product.sku})`,
  });

  if (product.approvalStatus === 'pending_approval') {
    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        createNotification({
          userId: admin._id,
          title: wasRejected ? 'Corrected Saree Resubmitted' : 'Saree Ready for Review',
          message: `${req.user.name} submitted "${product.name}" (${product.sku}) for approval.`,
          type: 'product',
          link: '/admin/approvals',
        })
      )
    );
  }

  res.json({
    success: true,
    message:
      product.approvalStatus === 'pending_approval'
        ? 'Submission sent for Admin approval.'
        : 'Draft updated.',
    product,
  });
});
