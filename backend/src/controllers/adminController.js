import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { Coupon } from '../models/Coupon.js';
import { Review } from '../models/Review.js';
import { ReturnRequest } from '../models/ReturnRequest.js';
import { StockHistory } from '../models/StockHistory.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { Banner, StoreSettings, ContactInquiry } from '../models/StoreMeta.js';
import { createSlug, sanitizeCsvCell } from '../utils/helpers.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logActivity, createNotification } from '../services/activityService.js';
import { restockOrderItems } from '../services/inventoryService.js';
import { getStoreSettingsDoc } from '../services/pricingService.js';
import { resolveProductSku } from '../services/skuService.js';

function resolveDateCutoff(range) {
  const now = new Date();
  if (range === '7d') return new Date(now.getTime() - 7 * 86400000);
  if (range === '30d') return new Date(now.getTime() - 30 * 86400000);
  if (range === '90d') return new Date(now.getTime() - 90 * 86400000);
  return null;
}

// 1. DASHBOARD OVERVIEW & ANALYTICS
export const getAdminDashboard = asyncHandler(async (req, res) => {
  const range = req.query.range || '30d';
  const cutoff = resolveDateCutoff(range);
  const orderDateFilter = cutoff ? { createdAt: { $gte: cutoff } } : {};

  const [
    totalOrders,
    totalCustomers,
    totalProducts,
    pendingApprovals,
    openReturns,
    openInquiries,
    statusBreakdown,
    salesSummaryAgg,
    salesTrendAgg,
    lowStockProducts,
    recentOrders,
    topProducts,
  ] = await Promise.all([
    Order.countDocuments(orderDateFilter),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments({ isArchived: false }),
    Product.countDocuments({ approvalStatus: 'pending_approval', isArchived: false }),
    ReturnRequest.countDocuments({ status: 'Pending' }),
    ContactInquiry.countDocuments({ status: { $ne: 'Resolved' } }),
    Order.aggregate([
      { $match: orderDateFilter },
      { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
    ]),
    Order.aggregate([
      {
        $match: {
          ...orderDateFilter,
          orderStatus: { $nin: ['Cancelled', 'Returned'] },
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          codCollected: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'Collected'] }, '$totalAmount', 0] },
          },
          codPending: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, '$totalAmount', 0] },
          },
        },
      },
    ]),
    Order.aggregate([
      {
        $match: {
          ...orderDateFilter,
          orderStatus: { $nin: ['Cancelled'] },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          sales: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Product.find({
      isArchived: false,
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    })
      .populate('category', 'name')
      .sort({ stock: 1 })
      .limit(10),
    Order.find({})
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(8),
    Product.find({ isArchived: false, approvalStatus: 'approved' })
      .sort({ soldCount: -1 })
      .limit(5)
      .select('name sku sellingPrice soldCount stock images'),
  ]);

  const statusMap = Object.fromEntries(statusBreakdown.map((s) => [s._id, s.count]));
  const summary = salesSummaryAgg[0] || { totalRevenue: 0, codCollected: 0, codPending: 0 };

  res.json({
    success: true,
    range,
    kpis: {
      totalOrders,
      totalCustomers,
      totalProducts,
      totalRevenue: summary.totalRevenue,
      codCollected: summary.codCollected,
      codPending: summary.codPending,
      pendingOrders:
        (statusMap.Placed || 0) + (statusMap.Confirmed || 0) + (statusMap.Processing || 0),
      completedOrders: statusMap.Delivered || 0,
      cancelledOrders: statusMap.Cancelled || 0,
      pendingApprovals,
      openReturns,
      openInquiries,
    },
    charts: {
      salesTrend: salesTrendAgg.map((row) => ({
        date: row._id,
        sales: row.sales,
        orders: row.orders,
      })),
      orderStatusDistribution: statusBreakdown.map((row) => ({
        status: row._id,
        count: row.count,
      })),
    },
    lowStockProducts,
    recentOrders,
    topProducts,
  });
});

// 2. PRODUCT MANAGEMENT & APPROVAL QUEUE
export const adminListProducts = asyncHandler(async (req, res) => {
  const { approvalStatus, published, archived, lowStock, search, category } = req.query;
  const filter = {};

  if (archived === 'true') filter.isArchived = true;
  else if (archived !== 'all') filter.isArchived = false;

  if (approvalStatus) filter.approvalStatus = approvalStatus;
  if (published === 'true') filter.isPublished = true;
  if (published === 'false') filter.isPublished = false;
  if (category) filter.category = category;
  if (lowStock === 'true') filter.$expr = { $lte: ['$stock', '$lowStockThreshold'] };

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { sku: regex }, { fabric: regex }, { color: regex }];
  }

  const products = await Product.find(filter)
    .populate('category', 'name slug')
    .populate('submittedBy', 'name email role')
    .populate('reviewedBy', 'name')
    .sort({ updatedAt: -1 });

  res.json({ success: true, products });
});

export const adminCreateProduct = asyncHandler(async (req, res) => {
  const body = req.body;
  const baseSlug = createSlug(body.name) || `saree-${Date.now()}`;
  const existsSlug = await Product.findOne({ slug: baseSlug });
  const slug = existsSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
  const sku = await resolveProductSku(body.sku, body.category);

  const images =
    Array.isArray(body.images) && body.images.length > 0
      ? body.images.map((img, i) => ({
          url: typeof img === 'string' ? img : img.url,
          alt: (typeof img === 'object' && img.alt) || `${body.name} view ${i + 1}`,
          isPrimary: i === 0,
        }))
      : [{ url: '/images/sarees/banarasi-crimson.jpg', alt: body.name, isPrimary: true }];

  const product = await Product.create({
    name: body.name.trim(),
    slug,
    sku,
    description: body.description.trim(),
    shortDescription: (body.shortDescription || '').trim(),
    images,
    category: body.category,
    subcategory: (body.subcategory || '').trim(),
    originalPrice: Number(body.originalPrice),
    sellingPrice: Number(body.sellingPrice),
    fabric: body.fabric.trim(),
    color: body.color.trim(),
    design: (body.design || '').trim(),
    occasion: body.occasion.trim(),
    sareeLength: body.sareeLength || undefined,
    blousePiece: body.blousePiece || undefined,
    careInstructions: body.careInstructions || undefined,
    stock: Math.max(0, Number(body.stock) || 0),
    lowStockThreshold: Number(body.lowStockThreshold) || 5,
    isFeatured: Boolean(body.isFeatured),
    isTrending: Boolean(body.isTrending),
    isNewArrival: Boolean(body.isNewArrival),
    isBestSeller: Boolean(body.isBestSeller),
    approvalStatus: 'approved',
    isPublished: body.isPublished !== false,
    submittedBy: req.user._id,
    reviewedBy: req.user._id,
    reviewedAt: new Date(),
    seo: body.seo || {},
  });

  await StockHistory.create({
    product: product._id,
    previousStock: 0,
    change: product.stock,
    newStock: product.stock,
    reason: 'initial',
    note: 'Created by Admin',
    performedBy: req.user._id,
  });

  await logActivity({
    actor: req.user,
    action: 'admin_product_created',
    entityType: 'Product',
    entityId: product._id,
    summary: `Admin created product "${product.name}" (${product.sku})`,
  });

  res.status(201).json({ success: true, message: `Product created with SKU ${product.sku}.`, product });
});

export const adminUpdateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);

  const prevStock = product.stock;
  const fields = [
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
    'stock',
    'lowStockThreshold',
    'isFeatured',
    'isTrending',
    'isNewArrival',
    'isBestSeller',
    'isPublished',
    'isArchived',
    'seo',
  ];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      if (['originalPrice', 'sellingPrice', 'stock', 'lowStockThreshold'].includes(field)) {
        product[field] = Math.max(0, Number(req.body[field]) || 0);
      } else {
        product[field] = req.body[field];
      }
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

  if (Array.isArray(req.body.images) && req.body.images.length > 0) {
    product.images = req.body.images.map((img, i) => ({
      url: typeof img === 'string' ? img : img.url,
      alt: (typeof img === 'object' && img.alt) || `${product.name} view ${i + 1}`,
      isPrimary: i === 0,
    }));
  }

  await product.save();

  if (product.stock !== prevStock) {
    await StockHistory.create({
      product: product._id,
      previousStock: prevStock,
      change: product.stock - prevStock,
      newStock: product.stock,
      reason: 'manual_adjustment',
      note: req.body.stockNote || 'Updated in Admin product editor',
      performedBy: req.user._id,
    });
  }

  await logActivity({
    actor: req.user,
    action: 'admin_product_updated',
    entityType: 'Product',
    entityId: product._id,
    summary: `Updated product "${product.name}" (${product.sku})`,
  });

  res.json({ success: true, message: 'Product updated.', product });
});

export const adminArchiveOrDeleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);

  if (req.query.permanent === 'true') {
    await Product.deleteOne({ _id: product._id });
    return res.json({ success: true, message: 'Product permanently deleted.' });
  }

  product.isArchived = !product.isArchived;
  if (product.isArchived) product.isPublished = false;
  await product.save();

  await logActivity({
    actor: req.user,
    action: product.isArchived ? 'product_archived' : 'product_restored',
    entityType: 'Product',
    entityId: product._id,
    summary: `${product.isArchived ? 'Archived' : 'Restored'} "${product.name}"`,
  });

  res.json({
    success: true,
    message: product.isArchived ? 'Product archived.' : 'Product restored.',
    product,
  });
});

export const approveProductSubmission = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);

  const publishImmediately = req.body.publishImmediately !== false;
  product.approvalStatus = 'approved';
  product.isPublished = publishImmediately;
  product.rejectionReason = '';
  product.reviewedBy = req.user._id;
  product.reviewedAt = new Date();
  await product.save();

  await logActivity({
    actor: req.user,
    action: 'product_approved',
    entityType: 'Product',
    entityId: product._id,
    summary: `Approved "${product.name}" (${product.sku})${publishImmediately ? ' and published to storefront' : ''}`,
  });

  if (product.submittedBy) {
    await createNotification({
      userId: product.submittedBy,
      title: 'Product Approved',
      message: `Your submission "${product.name}" (${product.sku}) was approved by Admin.`,
      type: 'product',
      link: '/uploader/products',
    });
  }

  res.json({
    success: true,
    message: `Product approved${publishImmediately ? ' and published' : ''}.`,
    product,
  });
});

export const rejectProductSubmission = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  if (!reason || !String(reason).trim()) {
    throw new AppError('Please provide a rejection comment so the uploader can correct the listing.', 400);
  }

  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);

  product.approvalStatus = 'rejected';
  product.isPublished = false;
  product.rejectionReason = String(reason).trim();
  product.reviewedBy = req.user._id;
  product.reviewedAt = new Date();
  await product.save();

  await logActivity({
    actor: req.user,
    action: 'product_rejected',
    entityType: 'Product',
    entityId: product._id,
    summary: `Rejected "${product.name}" (${product.sku}): ${product.rejectionReason}`,
  });

  if (product.submittedBy) {
    await createNotification({
      userId: product.submittedBy,
      title: 'Product Needs Revision',
      message: `"${product.name}" was rejected: ${product.rejectionReason}`,
      type: 'product',
      link: `/uploader/products/${product._id}/edit`,
    });
  }

  res.json({ success: true, message: 'Product rejected with feedback.', product });
});

// 3. INVENTORY MANAGEMENT
export const adjustProductStock = asyncHandler(async (req, res) => {
  const { stock, lowStockThreshold, note = 'Manual inventory update' } = req.body;
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);

  const prevStock = product.stock;
  const nextStock = Math.max(0, Number(stock));
  product.stock = nextStock;
  if (lowStockThreshold !== undefined) {
    product.lowStockThreshold = Math.max(0, Number(lowStockThreshold));
  }
  await product.save();

  await StockHistory.create({
    product: product._id,
    previousStock: prevStock,
    change: nextStock - prevStock,
    newStock: nextStock,
    reason: 'manual_adjustment',
    note: note.trim(),
    performedBy: req.user._id,
  });

  res.json({ success: true, message: 'Inventory updated.', product });
});

export const getStockHistory = asyncHandler(async (req, res) => {
  const filter = req.query.productId ? { product: req.query.productId } : {};
  const history = await StockHistory.find(filter)
    .populate('product', 'name sku')
    .populate('performedBy', 'name role')
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ success: true, history });
});

// 4. ORDER & RETURN MANAGEMENT
export const adminListOrders = asyncHandler(async (req, res) => {
  const { status, paymentStatus, search, fromDate, toDate } = req.query;
  const filter = {};
  if (status) filter.orderStatus = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (fromDate || toDate) {
    filter.createdAt = {};
    if (fromDate) filter.createdAt.$gte = new Date(fromDate);
    if (toDate) {
      const end = new Date(toDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { orderNumber: regex },
      { guestEmail: regex },
      { 'shippingAddress.fullName': regex },
      { 'shippingAddress.phone': regex },
      { trackingNumber: regex },
    ];
  }

  const orders = await Order.find(filter)
    .populate('user', 'name email phone')
    .sort({ createdAt: -1 });
  res.json({ success: true, orders });
});

export const adminUpdateOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found.', 404);

  const {
    orderStatus,
    paymentStatus,
    courierName,
    trackingNumber,
    estimatedDeliveryDate,
    note = '',
  } = req.body;

  const previousStatus = order.orderStatus;

  if (courierName !== undefined) order.courierName = String(courierName).trim();
  if (trackingNumber !== undefined) order.trackingNumber = String(trackingNumber).trim();
  if (estimatedDeliveryDate) order.estimatedDeliveryDate = new Date(estimatedDeliveryDate);

  // Only authorized admin can mark COD payment as Collected
  if (paymentStatus && paymentStatus !== order.paymentStatus) {
    order.paymentStatus = paymentStatus;
    if (paymentStatus === 'Collected') {
      order.codCollectedAt = new Date();
      order.codCollectedBy = req.user._id;
    }
  }

  if (orderStatus && orderStatus !== previousStatus) {
    order.orderStatus = orderStatus;
    order.statusHistory.push({
      status: orderStatus,
      note: note.trim() || `Order status updated to ${orderStatus}`,
      updatedBy: req.user._id,
      updatedAt: new Date(),
    });

    // Restock if transitioning to Cancelled or Returned from a non-cancelled state
    if (
      ['Cancelled', 'Returned'].includes(orderStatus) &&
      !['Cancelled', 'Returned'].includes(previousStatus)
    ) {
      await restockOrderItems(
        order.items,
        order.orderNumber,
        orderStatus === 'Cancelled' ? 'order_cancelled' : 'return_restocked',
        req.user._id
      );
      if (order.paymentStatus === 'Pending') {
        order.paymentStatus = 'Not Applicable';
      }
    }
  }

  await order.save();

  await logActivity({
    actor: req.user,
    action: 'order_updated',
    entityType: 'Order',
    entityId: order._id,
    summary: `Updated order ${order.orderNumber} (${order.orderStatus}, payment: ${order.paymentStatus})`,
  });

  if (order.user) {
    await createNotification({
      userId: order.user,
      title: `Order ${order.orderNumber} Updated`,
      message: `Your order status is now ${order.orderStatus}.${order.trackingNumber ? ` Tracking: ${order.trackingNumber}` : ''}`,
      type: 'order',
      link: `/account/orders/${order._id}`,
    });
  }

  res.json({ success: true, message: 'Order updated.', order });
});

export const adminListReturns = asyncHandler(async (_req, res) => {
  const requests = await ReturnRequest.find({})
    .populate('order', 'orderNumber totalAmount orderStatus paymentStatus items')
    .populate('user', 'name email phone')
    .sort({ createdAt: -1 });
  res.json({ success: true, requests });
});

export const adminProcessReturn = asyncHandler(async (req, res) => {
  const { status, refundStatus, adminNote = '', restock = false } = req.body;
  const requestDoc = await ReturnRequest.findById(req.params.id).populate('order');
  if (!requestDoc) throw new AppError('Request not found.', 404);

  requestDoc.status = status;
  if (refundStatus) requestDoc.refundStatus = refundStatus;
  requestDoc.adminNote = adminNote.trim();
  requestDoc.processedBy = req.user._id;
  requestDoc.processedAt = new Date();
  await requestDoc.save();

  const order = await Order.findById(requestDoc.order._id);
  if (order) {
    if (status === 'Approved' || status === 'Completed') {
      const targetOrderStatus =
        requestDoc.type === 'cancellation' ? 'Cancelled' : 'Returned';
      const alreadyRestocked = ['Cancelled', 'Returned'].includes(order.orderStatus);
      order.orderStatus = targetOrderStatus;
      if (refundStatus === 'Processed') order.paymentStatus = 'Refunded';
      else if (targetOrderStatus === 'Cancelled' && order.paymentStatus === 'Pending') {
        order.paymentStatus = 'Not Applicable';
      }
      order.statusHistory.push({
        status: targetOrderStatus,
        note: adminNote.trim() || `${requestDoc.type} ${status.toLowerCase()} by Admin.`,
        updatedBy: req.user._id,
        updatedAt: new Date(),
      });
      await order.save();

      if ((restock || requestDoc.type === 'cancellation') && !alreadyRestocked) {
        await restockOrderItems(
          order.items,
          order.orderNumber,
          requestDoc.type === 'cancellation' ? 'order_cancelled' : 'return_restocked',
          req.user._id
        );
      }
    } else if (status === 'Rejected') {
      order.orderStatus = requestDoc.type === 'cancellation' ? 'Processing' : 'Delivered';
      order.statusHistory.push({
        status: order.orderStatus,
        note: adminNote.trim() || `${requestDoc.type} request declined by Admin.`,
        updatedBy: req.user._id,
        updatedAt: new Date(),
      });
      await order.save();
    }
  }

  res.json({ success: true, message: 'Request updated.', request: requestDoc });
});

// 5. CUSTOMER & SUPPORT MANAGEMENT
export const adminListCustomers = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const filter = { role: { $in: ['customer', 'uploader'] } };
  if (req.query.role) filter.role = req.query.role;
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  const orderAgg = await Order.aggregate([
    { $match: { user: { $ne: null } } },
    {
      $group: {
        _id: '$user',
        orderCount: { $sum: 1 },
        totalSpent: { $sum: '$totalAmount' },
      },
    },
  ]);
  const statMap = new Map(orderAgg.map((a) => [String(a._id), a]));

  const customers = users.map((u) => ({
    ...u.toSafeJSON(),
    orderCount: statMap.get(String(u._id))?.orderCount || 0,
    totalSpent: statMap.get(String(u._id))?.totalSpent || 0,
  }));

  res.json({ success: true, customers });
});

export const adminGetCustomerDetail = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404);
  const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 });
  res.json({ success: true, customer: user.toSafeJSON(), orders });
});

export const adminToggleUserActive = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404);
  if (user._id.toString() === req.user._id.toString()) {
    throw new AppError('You cannot deactivate your own administrator account.', 400);
  }
  user.isActive = !user.isActive;
  await user.save();

  await logActivity({
    actor: req.user,
    action: user.isActive ? 'user_reactivated' : 'user_deactivated',
    entityType: 'User',
    entityId: user._id,
    summary: `${user.isActive ? 'Reactivated' : 'Deactivated'} account ${user.email}`,
  });

  res.json({
    success: true,
    message: user.isActive ? 'Account reactivated.' : 'Account disabled.',
    user: user.toSafeJSON(),
  });
});

export const adminListInquiries = asyncHandler(async (_req, res) => {
  const inquiries = await ContactInquiry.find({}).sort({ createdAt: -1 });
  res.json({ success: true, inquiries });
});

export const adminUpdateInquiry = asyncHandler(async (req, res) => {
  const inquiry = await ContactInquiry.findById(req.params.id);
  if (!inquiry) throw new AppError('Inquiry not found.', 404);
  if (req.body.status) inquiry.status = req.body.status;
  if (req.body.adminReply !== undefined) inquiry.adminReply = req.body.adminReply;
  await inquiry.save();
  res.json({ success: true, message: 'Inquiry updated.', inquiry });
});

// 6. COUPONS, BANNERS, REVIEWS, SETTINGS & REPORTS
export const adminListCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find({}).sort({ createdAt: -1 });
  res.json({ success: true, coupons });
});

export const adminCreateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create({
    code: String(req.body.code).toUpperCase().trim(),
    description: req.body.description || '',
    discountType: req.body.discountType,
    discountValue: Number(req.body.discountValue),
    minOrderAmount: Number(req.body.minOrderAmount) || 0,
    maxDiscountAmount: req.body.maxDiscountAmount ? Number(req.body.maxDiscountAmount) : null,
    validFrom: new Date(req.body.validFrom),
    validUntil: new Date(req.body.validUntil),
    usageLimit: req.body.usageLimit ? Number(req.body.usageLimit) : null,
    isActive: req.body.isActive !== false,
  });
  res.status(201).json({ success: true, message: 'Coupon created.', coupon });
});

export const adminUpdateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!coupon) throw new AppError('Coupon not found.', 404);
  res.json({ success: true, message: 'Coupon updated.', coupon });
});

export const adminDeleteCoupon = asyncHandler(async (req, res) => {
  const deleted = await Coupon.findByIdAndDelete(req.params.id);
  if (!deleted) throw new AppError('Coupon not found.', 404);
  res.json({ success: true, message: 'Coupon deleted.' });
});

export const adminListBanners = asyncHandler(async (_req, res) => {
  const banners = await Banner.find({}).sort({ placement: 1, displayOrder: 1 });
  res.json({ success: true, banners });
});

export const adminCreateBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.create(req.body);
  res.status(201).json({ success: true, message: 'Banner created.', banner });
});

export const adminUpdateBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!banner) throw new AppError('Banner not found.', 404);
  res.json({ success: true, message: 'Banner updated.', banner });
});

export const adminDeleteBanner = asyncHandler(async (req, res) => {
  await Banner.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Banner deleted.' });
});

export const adminListReviews = asyncHandler(async (_req, res) => {
  const reviews = await Review.find({})
    .populate('product', 'name slug sku')
    .populate('user', 'name email')
    .sort({ createdAt: -1 });
  res.json({ success: true, reviews });
});

export const adminToggleReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new AppError('Review not found.', 404);
  review.isApproved = !review.isApproved;
  await review.save();
  res.json({ success: true, message: 'Review visibility updated.', review });
});

export const adminDeleteReview = asyncHandler(async (req, res) => {
  await Review.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Review deleted.' });
});

export const adminGetSettings = asyncHandler(async (_req, res) => {
  const settings = await getStoreSettingsDoc();
  res.json({ success: true, settings });
});

export const adminUpdateSettings = asyncHandler(async (req, res) => {
  const settings = await getStoreSettingsDoc();
  const allowed = [
    'storeName',
    'tagline',
    'announcementText',
    'whatsappNumber',
    'supportEmail',
    'supportPhone',
    'storeAddress',
    'instagramUrl',
    'facebookUrl',
    'pinterestUrl',
    'shippingCharge',
    'freeShippingThreshold',
    'taxRatePercent',
    'estimatedDeliveryDaysMin',
    'estimatedDeliveryDaysMax',
    'allowGuestCheckout',
  ];
  for (const field of allowed) {
    if (req.body[field] !== undefined) settings[field] = req.body[field];
  }
  await settings.save();

  await logActivity({
    actor: req.user,
    action: 'settings_updated',
    entityType: 'Settings',
    entityId: settings._id,
    summary: 'Updated store configuration & shipping settings',
  });

  res.json({ success: true, message: 'Store settings saved.', settings });
});

export const adminGetReports = asyncHandler(async (_req, res) => {
  const now = new Date();
  const dayAgo = new Date(now.getTime() - 24 * 3600000);
  const weekAgo = new Date(now.getTime() - 7 * 86400000);
  const monthAgo = new Date(now.getTime() - 30 * 86400000);

  const summarizeSales = async (since) => {
    const resAgg = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: since },
          orderStatus: { $nin: ['Cancelled'] },
        },
      },
      {
        $group: {
          _id: null,
          orders: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
          codCollected: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'Collected'] }, '$totalAmount', 0] },
          },
        },
      },
    ]);
    return resAgg[0] || { orders: 0, revenue: 0, codCollected: 0 };
  };

  const [daily, weekly, monthly, bestSellers, inventorySummary, topCustomers, activityLogs] =
    await Promise.all([
      summarizeSales(dayAgo),
      summarizeSales(weekAgo),
      summarizeSales(monthAgo),
      Product.find({ isArchived: false, approvalStatus: 'approved' })
        .populate('category', 'name')
        .sort({ soldCount: -1 })
        .limit(10)
        .select('name sku sellingPrice soldCount stock category ratingAverage'),
      Product.aggregate([
        { $match: { isArchived: false } },
        {
          $group: {
            _id: null,
            totalSkus: { $sum: 1 },
            totalUnits: { $sum: '$stock' },
            inventoryValue: { $sum: { $multiply: ['$stock', '$sellingPrice'] } },
            outOfStockCount: { $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] } },
            lowStockCount: {
              $sum: {
                $cond: [
                  { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$lowStockThreshold'] }] },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
      Order.aggregate([
        { $match: { user: { $ne: null }, orderStatus: { $nin: ['Cancelled'] } } },
        {
          $group: {
            _id: '$user',
            orders: { $sum: 1 },
            totalSpent: { $sum: '$totalAmount' },
          },
        },
        { $sort: { totalSpent: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'customer',
          },
        },
        { $unwind: '$customer' },
        {
          $project: {
            name: '$customer.name',
            email: '$customer.email',
            orders: 1,
            totalSpent: 1,
          },
        },
      ]),
      ActivityLog.find({}).sort({ createdAt: -1 }).limit(30),
    ]);

  res.json({
    success: true,
    salesSummary: { daily, weekly, monthly },
    bestSellers,
    inventorySummary: inventorySummary[0] || {
      totalSkus: 0,
      totalUnits: 0,
      inventoryValue: 0,
      outOfStockCount: 0,
      lowStockCount: 0,
    },
    topCustomers,
    activityLogs,
  });
});

export const exportCsvReport = asyncHandler(async (req, res) => {
  const { type = 'orders' } = req.query;
  let headers = [];
  let rows = [];

  if (type === 'inventory') {
    headers = ['SKU', 'Product Name', 'Category', 'Selling Price', 'Stock', 'Status', 'Units Sold'];
    const products = await Product.find({ isArchived: false }).populate('category', 'name');
    rows = products.map((p) => [
      p.sku,
      p.name,
      p.category?.name || '',
      p.sellingPrice,
      p.stock,
      p.approvalStatus,
      p.soldCount,
    ]);
  } else if (type === 'customers') {
    headers = ['Name', 'Email', 'Phone', 'Role', 'Active', 'Joined'];
    const users = await User.find({ role: 'customer' }).sort({ createdAt: -1 });
    rows = users.map((u) => [
      u.name,
      u.email,
      u.phone,
      u.role,
      u.isActive ? 'Yes' : 'No',
      u.createdAt.toISOString().slice(0, 10),
    ]);
  } else {
    headers = [
      'Order Number',
      'Date',
      'Customer',
      'City',
      'Items',
      'Subtotal',
      'Discount',
      'Shipping',
      'Tax',
      'Total',
      'Payment Method',
      'Payment Status',
      'Order Status',
      'Courier',
      'Tracking',
    ];
    const orders = await Order.find({}).sort({ createdAt: -1 });
    rows = orders.map((o) => [
      o.orderNumber,
      o.createdAt.toISOString().slice(0, 10),
      o.shippingAddress.fullName,
      o.shippingAddress.city,
      o.items.reduce((s, i) => s + i.quantity, 0),
      o.subtotal,
      o.discountAmount,
      o.shippingCharge,
      o.taxAmount,
      o.totalAmount,
      o.paymentMethod,
      o.paymentStatus,
      o.orderStatus,
      o.courierName,
      o.trackingNumber,
    ]);
  }

  const csv = [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((r) => r.map(sanitizeCsvCell).join(',')),
  ].join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="kalavastra-${type}-report.csv"`);
  res.send(csv);
});
