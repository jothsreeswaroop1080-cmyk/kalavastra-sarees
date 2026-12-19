import { Order } from '../models/Order.js';
import { Cart } from '../models/Cart.js';
import { Coupon } from '../models/Coupon.js';
import { ReturnRequest } from '../models/ReturnRequest.js';
import { User } from '../models/User.js';
import { calculateOrderTotals, getStoreSettingsDoc } from '../services/pricingService.js';
import { reserveOrderStock } from '../services/inventoryService.js';
import { logActivity, createNotification } from '../services/activityService.js';
import { generateOrderNumber } from '../utils/helpers.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const placeCodOrder = asyncHandler(async (req, res) => {
  const {
    items: clientItems,
    shippingAddress,
    couponCode = '',
    paymentMethod = 'COD',
    guestEmail = '',
    customerNote = '',
    idempotencyKey,
  } = req.body;

  if (paymentMethod !== 'COD') {
    throw new AppError(
      'Only Cash on Delivery (COD) is supported in this store configuration.',
      400
    );
  }

  // Prevent duplicate orders from double clicks or network retries
  if (idempotencyKey) {
    const existing = await Order.findOne({ idempotencyKey: String(idempotencyKey) });
    if (existing) {
      return res.status(200).json({
        success: true,
        message: 'Order already confirmed.',
        order: existing,
        duplicatePrevented: true,
      });
    }
  }

  const settings = await getStoreSettingsDoc();
  if (!req.user && !settings.allowGuestCheckout) {
    throw new AppError('Please sign in to place an order.', 401);
  }
  if (!req.user && !guestEmail) {
    throw new AppError('Email address is required for guest checkout.', 400);
  }

  let sourceItems = clientItems;
  let effectiveCoupon = couponCode;

  if (req.user) {
    const cart = await Cart.findOne({ user: req.user._id });
    if (cart && cart.items.length > 0 && (!Array.isArray(clientItems) || clientItems.length === 0)) {
      sourceItems = cart.items;
      if (!effectiveCoupon && cart.couponCode) {
        effectiveCoupon = cart.couponCode;
      }
    }
  }

  const pricing = await calculateOrderTotals(sourceItems, effectiveCoupon);
  const orderNumber = generateOrderNumber();

  await reserveOrderStock(pricing.items, orderNumber, req.user?._id || null);

  const estimatedDeliveryDate = new Date();
  estimatedDeliveryDate.setDate(
    estimatedDeliveryDate.getDate() + (pricing.estimatedDeliveryDaysMax || 6)
  );

  let order;
  try {
    order = await Order.create({
      orderNumber,
      idempotencyKey: idempotencyKey ? String(idempotencyKey) : undefined,
      user: req.user?._id || undefined,
      guestEmail: req.user ? req.user.email : String(guestEmail).toLowerCase().trim(),
      items: pricing.items,
      shippingAddress: {
        fullName: shippingAddress.fullName.trim(),
        phone: shippingAddress.phone.trim(),
        line1: shippingAddress.line1.trim(),
        line2: (shippingAddress.line2 || '').trim(),
        landmark: (shippingAddress.landmark || '').trim(),
        city: shippingAddress.city.trim(),
        state: shippingAddress.state.trim(),
        postalCode: shippingAddress.postalCode.trim(),
        country: shippingAddress.country || 'India',
      },
      subtotal: pricing.subtotal,
      discountAmount: pricing.discountAmount,
      couponCode: pricing.couponCode,
      shippingCharge: pricing.shippingCharge,
      taxAmount: pricing.taxAmount,
      totalAmount: pricing.totalAmount,
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      orderStatus: 'Placed',
      estimatedDeliveryDate,
      customerNote: (customerNote || '').trim(),
      statusHistory: [
        {
          status: 'Placed',
          note: 'Cash on Delivery order received and stock reserved.',
          updatedBy: req.user?._id || undefined,
          updatedAt: new Date(),
        },
      ],
    });
  } catch (err) {
    // If order creation fails after stock deduction, restore stock immediately
    const { restockOrderItems } = await import('../services/inventoryService.js');
    await restockOrderItems(pricing.items, orderNumber, 'order_cancelled', req.user?._id || null);
    throw err;
  }

  if (pricing.couponDoc) {
    await Coupon.updateOne({ _id: pricing.couponDoc._id }, { $inc: { usedCount: 1 } });
  }

  if (req.user) {
    await Cart.updateOne(
      { user: req.user._id },
      { $set: { items: [], couponCode: '' } }
    );
  }

  await logActivity({
    actor: req.user,
    action: 'order_placed',
    entityType: 'Order',
    entityId: order._id,
    summary: `COD order ${order.orderNumber} placed for ₹${order.totalAmount.toLocaleString('en-IN')}`,
  });

  // Notify admins of new order
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  await Promise.all(
    admins.map((admin) =>
      createNotification({
        userId: admin._id,
        title: `New COD Order ${order.orderNumber}`,
        message: `${order.shippingAddress.fullName} placed a COD order of ₹${order.totalAmount.toLocaleString('en-IN')}.`,
        type: 'order',
        link: `/admin/orders/${order._id}`,
      })
    )
  );

  res.status(201).json({
    success: true,
    message: 'Your Cash on Delivery order has been confirmed.',
    order,
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  const returns = await ReturnRequest.find({ user: req.user._id }).sort({ createdAt: -1 });

  res.json({ success: true, orders, returns });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email phone');
  if (!order) throw new AppError('Order not found.', 404);

  const isAdmin = req.user?.role === 'admin';
  const isOwner = req.user && order.user && order.user._id.toString() === req.user._id.toString();

  if (!isAdmin && !isOwner) {
    throw new AppError('You do not have permission to view this order.', 403);
  }

  const returnRequests = await ReturnRequest.find({ order: order._id }).sort({ createdAt: -1 });
  res.json({ success: true, order, returnRequests });
});

export const trackOrderPublic = asyncHandler(async (req, res) => {
  const { orderNumber, contact } = req.query;
  if (!orderNumber || !String(orderNumber).trim()) {
    throw new AppError('Please provide an order number.', 400);
  }

  const order = await Order.findOne({
    orderNumber: String(orderNumber).trim().toUpperCase(),
  });
  if (!order) {
    throw new AppError('No order found with this order number.', 404);
  }

  const isOwnerOrAdmin =
    req.user &&
    (req.user.role === 'admin' ||
      (order.user && order.user.toString() === req.user._id.toString()));

  if (!isOwnerOrAdmin) {
    const cleanContact = String(contact || '').trim().toLowerCase();
    const orderEmail = (order.guestEmail || '').toLowerCase();
    const orderPhone = (order.shippingAddress?.phone || '').replace(/\D/g, '');
    const inputDigits = cleanContact.replace(/\D/g, '');

    const matchesEmail = cleanContact && orderEmail && cleanContact === orderEmail;
    const matchesPhone =
      inputDigits.length >= 4 && orderPhone && orderPhone.endsWith(inputDigits.slice(-4));

    if (!matchesEmail && !matchesPhone) {
      throw new AppError(
        'Please enter the matching email address or phone number used for this order.',
        403
      );
    }
  }

  res.json({
    success: true,
    tracking: {
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      courierName: order.courierName,
      trackingNumber: order.trackingNumber,
      estimatedDeliveryDate: order.estimatedDeliveryDate,
      createdAt: order.createdAt,
      totalAmount: order.totalAmount,
      itemCount: order.items.reduce((sum, i) => sum + i.quantity, 0),
      shippingCity: `${order.shippingAddress.city}, ${order.shippingAddress.state}`,
      statusHistory: order.statusHistory,
      items: order.items,
    },
  });
});

export const requestOrderCancellation = asyncHandler(async (req, res) => {
  const { reason, details = '' } = req.body;
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);

  if (!['Placed', 'Confirmed', 'Processing'].includes(order.orderStatus)) {
    throw new AppError(
      `Cancellation is not available once an order is ${order.orderStatus}.`,
      400
    );
  }

  order.orderStatus = 'Cancellation Requested';
  order.cancellationReason = reason.trim();
  order.statusHistory.push({
    status: 'Cancellation Requested',
    note: `Customer requested cancellation: ${reason.trim()}`,
    updatedBy: req.user._id,
    updatedAt: new Date(),
  });
  await order.save();

  const requestDoc = await ReturnRequest.create({
    order: order._id,
    user: req.user._id,
    type: 'cancellation',
    reason: reason.trim(),
    details: details.trim(),
    status: 'Pending',
    refundStatus: order.paymentStatus === 'Collected' ? 'Pending' : 'Not Required',
  });

  await logActivity({
    actor: req.user,
    action: 'cancellation_requested',
    entityType: 'ReturnRequest',
    entityId: requestDoc._id,
    summary: `Cancellation requested for order ${order.orderNumber}`,
  });

  res.status(201).json({
    success: true,
    message: 'Cancellation request submitted for admin review.',
    order,
    request: requestDoc,
  });
});

export const requestOrderReturn = asyncHandler(async (req, res) => {
  const { type = 'return', reason, details = '' } = req.body;
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);

  if (order.orderStatus !== 'Delivered') {
    throw new AppError('Return or exchange requests can only be submitted after delivery.', 400);
  }

  const existingOpen = await ReturnRequest.findOne({
    order: order._id,
    type: { $in: ['return', 'exchange'] },
    status: { $in: ['Pending', 'Approved'] },
  });
  if (existingOpen) {
    throw new AppError('A return or exchange request is already active for this order.', 400);
  }

  order.orderStatus = 'Return Requested';
  order.statusHistory.push({
    status: 'Return Requested',
    note: `Customer requested ${type}: ${reason.trim()}`,
    updatedBy: req.user._id,
    updatedAt: new Date(),
  });
  await order.save();

  const requestDoc = await ReturnRequest.create({
    order: order._id,
    user: req.user._id,
    type: type === 'exchange' ? 'exchange' : 'return',
    reason: reason.trim(),
    details: details.trim(),
    status: 'Pending',
    refundStatus: order.paymentStatus === 'Collected' ? 'Pending' : 'Not Required',
  });

  await logActivity({
    actor: req.user,
    action: 'return_requested',
    entityType: 'ReturnRequest',
    entityId: requestDoc._id,
    summary: `${type} requested for order ${order.orderNumber}`,
  });

  res.status(201).json({
    success: true,
    message: 'Your return/exchange request has been submitted.',
    order,
    request: requestDoc,
  });
});
