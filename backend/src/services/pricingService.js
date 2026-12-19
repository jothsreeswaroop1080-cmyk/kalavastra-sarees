import { Product } from '../models/Product.js';
import { Coupon } from '../models/Coupon.js';
import { StoreSettings } from '../models/StoreMeta.js';
import { AppError } from '../utils/errors.js';

export async function getStoreSettingsDoc() {
  let settings = await StoreSettings.findOne({ key: 'default' });
  if (!settings) {
    settings = await StoreSettings.create({ key: 'default' });
  }
  return settings;
}

export async function evaluateCoupon(code, subtotal) {
  if (!code || !String(code).trim()) {
    return { coupon: null, discountAmount: 0, message: '' };
  }

  const normalized = String(code).trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalized });

  if (!coupon || !coupon.isActive) {
    throw new AppError('This coupon code is invalid or no longer active.', 400);
  }

  const now = new Date();
  if (now < coupon.validFrom) {
    throw new AppError('This coupon is not valid yet.', 400);
  }
  if (now > coupon.validUntil) {
    throw new AppError('This coupon has expired.', 400);
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new AppError('This coupon has reached its maximum usage limit.', 400);
  }
  if (subtotal < coupon.minOrderAmount) {
    throw new AppError(
      `Minimum order amount of ₹${coupon.minOrderAmount.toLocaleString('en-IN')} is required to use ${coupon.code}.`,
      400
    );
  }

  let discountAmount = 0;
  if (coupon.discountType === 'percentage') {
    discountAmount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscountAmount !== null && discountAmount > coupon.maxDiscountAmount) {
      discountAmount = coupon.maxDiscountAmount;
    }
  } else {
    discountAmount = Math.min(coupon.discountValue, subtotal);
  }

  return { coupon, discountAmount, message: `Coupon ${coupon.code} applied.` };
}

/**
 * Computes authoritative order pricing from MongoDB records only.
 * Never trusts client-submitted unit prices or totals.
 */
export async function calculateOrderTotals(rawItems, couponCode = '') {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new AppError('Your cart is empty.', 400);
  }

  const productIds = rawItems.map((item) => item.productId || item.product);
  const products = await Product.find({
    _id: { $in: productIds },
    isArchived: false,
    isPublished: true,
    approvalStatus: 'approved',
  });

  const productMap = new Map(products.map((p) => [p._id.toString(), p]));
  const validatedItems = [];
  let subtotal = 0;

  for (const raw of rawItems) {
    const id = String(raw.productId || raw.product || '');
    const qty = Math.max(1, Math.min(20, parseInt(raw.quantity, 10) || 1));
    const product = productMap.get(id);

    if (!product) {
      throw new AppError('One or more sarees in your cart are no longer available.', 400);
    }
    if (product.stock < qty) {
      throw new AppError(
        `Only ${product.stock} piece(s) of "${product.name}" are currently in stock.`,
        400
      );
    }

    const lineTotal = product.sellingPrice * qty;
    subtotal += lineTotal;

    const primaryImg = product.images.find((i) => i.isPrimary) || product.images[0];
    validatedItems.push({
      product: product._id,
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      image: primaryImg ? primaryImg.url : '/images/sarees/banarasi-crimson.jpg',
      price: product.sellingPrice,
      originalPrice: product.originalPrice,
      quantity: qty,
      lineTotal,
    });
  }

  const settings = await getStoreSettingsDoc();

  let coupon = null;
  let discountAmount = 0;
  if (couponCode) {
    const result = await evaluateCoupon(couponCode, subtotal);
    coupon = result.coupon;
    discountAmount = result.discountAmount;
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingCharge =
    discountedSubtotal >= settings.freeShippingThreshold ? 0 : settings.shippingCharge;
  const taxAmount = Math.round((discountedSubtotal * (settings.taxRatePercent || 0)) / 100);
  const totalAmount = discountedSubtotal + shippingCharge + taxAmount;

  return {
    items: validatedItems,
    subtotal,
    discountAmount,
    couponCode: coupon ? coupon.code : '',
    couponDoc: coupon,
    shippingCharge,
    taxRatePercent: settings.taxRatePercent || 0,
    taxAmount,
    totalAmount,
    freeShippingThreshold: settings.freeShippingThreshold,
    estimatedDeliveryDaysMin: settings.estimatedDeliveryDaysMin,
    estimatedDeliveryDaysMax: settings.estimatedDeliveryDaysMax,
  };
}
