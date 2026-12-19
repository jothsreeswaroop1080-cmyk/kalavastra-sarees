import { Cart } from '../models/Cart.js';
import { Wishlist } from '../models/Wishlist.js';
import { Address } from '../models/Address.js';
import { Product } from '../models/Product.js';
import { calculateOrderTotals } from '../services/pricingService.js';
import { AppError, asyncHandler } from '../utils/errors.js';

async function buildCartResponse(cartDoc) {
  if (!cartDoc || cartDoc.items.length === 0) {
    return {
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
  }

  // Prune unavailable/out-of-stock products gracefully during cart read
  const ids = cartDoc.items.map((i) => i.product);
  const activeProducts = await Product.find({
    _id: { $in: ids },
    isPublished: true,
    isArchived: false,
    approvalStatus: 'approved',
  });
  const activeMap = new Map(activeProducts.map((p) => [p._id.toString(), p]));

  const cleanItems = [];
  let changed = false;
  for (const item of cartDoc.items) {
    const p = activeMap.get(item.product.toString());
    if (!p || p.stock <= 0) {
      changed = true;
      continue;
    }
    const clampedQty = Math.min(item.quantity, p.stock);
    if (clampedQty !== item.quantity) changed = true;
    cleanItems.push({ product: p._id, quantity: clampedQty });
  }

  if (changed) {
    cartDoc.items = cleanItems;
    await cartDoc.save();
  }

  if (cleanItems.length === 0) {
    return {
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
  }

  let couponCode = cartDoc.couponCode || '';
  let totals;
  try {
    totals = await calculateOrderTotals(cleanItems, couponCode);
  } catch {
    // If coupon became ineligible after cart edit, clear coupon and recompute
    cartDoc.couponCode = '';
    await cartDoc.save();
    totals = await calculateOrderTotals(cleanItems, '');
  }

  const enrichedItems = totals.items.map((it) => {
    const prod = activeMap.get(it.product.toString());
    return {
      ...it,
      stock: prod?.stock ?? 0,
      fabric: prod?.fabric || '',
      color: prod?.color || '',
    };
  });

  return {
    items: enrichedItems,
    subtotal: totals.subtotal,
    discountAmount: totals.discountAmount,
    couponCode: totals.couponCode,
    shippingCharge: totals.shippingCharge,
    taxRatePercent: totals.taxRatePercent,
    taxAmount: totals.taxAmount,
    totalAmount: totals.totalAmount,
    freeShippingThreshold: totals.freeShippingThreshold,
    itemCount: enrichedItems.reduce((sum, i) => sum + i.quantity, 0),
  };
}

export const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  const summary = await buildCartResponse(cart);
  res.json({ success: true, cart: summary });
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const qty = Math.max(1, Math.min(20, parseInt(quantity, 10) || 1));

  const product = await Product.findOne({
    _id: productId,
    isPublished: true,
    isArchived: false,
    approvalStatus: 'approved',
  });
  if (!product) throw new AppError('Product not found or unavailable.', 404);
  if (product.stock < 1) throw new AppError('This saree is currently out of stock.', 400);

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] });
  }

  const idx = cart.items.findIndex((i) => i.product.toString() === product._id.toString());
  if (idx >= 0) {
    const nextQty = cart.items[idx].quantity + qty;
    if (nextQty > product.stock) {
      throw new AppError(`Only ${product.stock} piece(s) available in stock.`, 400);
    }
    cart.items[idx].quantity = nextQty;
  } else {
    if (qty > product.stock) {
      throw new AppError(`Only ${product.stock} piece(s) available in stock.`, 400);
    }
    cart.items.push({ product: product._id, quantity: qty });
  }

  await cart.save();
  const summary = await buildCartResponse(cart);
  res.json({ success: true, message: 'Added to shopping bag.', cart: summary });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const qty = parseInt(req.body.quantity, 10);

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new AppError('Cart not found.', 404);

  if (qty <= 0) {
    cart.items = cart.items.filter((i) => i.product.toString() !== productId);
  } else {
    const product = await Product.findById(productId);
    if (!product || product.stock < qty) {
      throw new AppError(
        `Only ${product?.stock || 0} piece(s) available in stock.`,
        400
      );
    }
    const item = cart.items.find((i) => i.product.toString() === productId);
    if (item) {
      item.quantity = Math.min(20, qty);
    }
  }

  await cart.save();
  const summary = await buildCartResponse(cart);
  res.json({ success: true, cart: summary });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.items = cart.items.filter((i) => i.product.toString() !== productId);
    await cart.save();
  }
  const summary = await buildCartResponse(cart);
  res.json({ success: true, message: 'Item removed from bag.', cart: summary });
});

export const mergeGuestCart = asyncHandler(async (req, res) => {
  const guestItems = Array.isArray(req.body.items) ? req.body.items : [];
  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] });
  }

  for (const g of guestItems) {
    const pid = g.productId || g.product;
    const qty = Math.max(1, parseInt(g.quantity, 10) || 1);
    const product = await Product.findOne({
      _id: pid,
      isPublished: true,
      isArchived: false,
      approvalStatus: 'approved',
      stock: { $gt: 0 },
    });
    if (!product) continue;

    const existing = cart.items.find((i) => i.product.toString() === product._id.toString());
    if (existing) {
      existing.quantity = Math.min(product.stock, existing.quantity + qty);
    } else {
      cart.items.push({ product: product._id, quantity: Math.min(product.stock, qty) });
    }
  }

  await cart.save();
  const summary = await buildCartResponse(cart);
  res.json({ success: true, cart: summary });
});

export const applyCartCoupon = asyncHandler(async (req, res) => {
  const { code } = req.body;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0) {
    throw new AppError('Add items to your shopping bag before applying a coupon.', 400);
  }

  if (!code || !String(code).trim()) {
    cart.couponCode = '';
    await cart.save();
    const summary = await buildCartResponse(cart);
    return res.json({ success: true, message: 'Coupon removed.', cart: summary });
  }

  await calculateOrderTotals(cart.items, code);
  cart.couponCode = String(code).trim().toUpperCase();
  await cart.save();

  const summary = await buildCartResponse(cart);
  res.json({ success: true, message: `Coupon ${cart.couponCode} applied.`, cart: summary });
});

export const previewOrderTotals = asyncHandler(async (req, res) => {
  const { items = [], couponCode = '' } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.json({
      success: true,
      summary: {
        items: [],
        subtotal: 0,
        discountAmount: 0,
        couponCode: '',
        shippingCharge: 0,
        taxRatePercent: 5,
        taxAmount: 0,
        totalAmount: 0,
        freeShippingThreshold: 4999,
      },
    });
  }
  const totals = await calculateOrderTotals(items, couponCode);
  res.json({ success: true, summary: totals });
});

// Wishlist
export const getWishlist = asyncHandler(async (req, res) => {
  const doc = await Wishlist.findOne({ user: req.user._id }).populate({
    path: 'products',
    match: { isPublished: true, isArchived: false, approvalStatus: 'approved' },
    populate: { path: 'category', select: 'name slug' },
  });
  res.json({ success: true, products: doc ? doc.products : [] });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findById(productId);
  if (!product) throw new AppError('Product not found.', 404);

  let doc = await Wishlist.findOne({ user: req.user._id });
  if (!doc) {
    doc = new Wishlist({ user: req.user._id, products: [] });
  }

  const exists = doc.products.some((id) => id.toString() === productId);
  if (exists) {
    doc.products = doc.products.filter((id) => id.toString() !== productId);
  } else {
    doc.products.push(product._id);
  }
  await doc.save();

  const populated = await Wishlist.findById(doc._id).populate({
    path: 'products',
    populate: { path: 'category', select: 'name slug' },
  });

  res.json({
    success: true,
    added: !exists,
    message: exists ? 'Removed from wishlist.' : 'Saved to wishlist.',
    products: populated.products,
  });
});

// Addresses
export const listAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, updatedAt: -1 });
  res.json({ success: true, addresses });
});

export const createAddress = asyncHandler(async (req, res) => {
  const { fullName, phone, line1, line2, landmark, city, state, postalCode, country, addressType, isDefault } = req.body;
  const count = await Address.countDocuments({ user: req.user._id });
  const makeDefault = Boolean(isDefault) || count === 0;

  if (makeDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
  }

  const address = await Address.create({
    user: req.user._id,
    fullName,
    phone,
    line1,
    line2: line2 || '',
    landmark: landmark || '',
    city,
    state,
    postalCode,
    country: country || 'India',
    addressType: addressType || 'home',
    isDefault: makeDefault,
  });

  res.status(201).json({ success: true, message: 'Address saved.', address });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) throw new AppError('Address not found.', 404);

  const fields = ['fullName', 'phone', 'line1', 'line2', 'landmark', 'city', 'state', 'postalCode', 'country', 'addressType'];
  for (const field of fields) {
    if (req.body[field] !== undefined) address[field] = req.body[field];
  }

  if (req.body.isDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
    address.isDefault = true;
  }

  await address.save();
  res.json({ success: true, message: 'Address updated.', address });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const deleted = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!deleted) throw new AppError('Address not found.', 404);

  if (deleted.isDefault) {
    const next = await Address.findOne({ user: req.user._id }).sort({ updatedAt: -1 });
    if (next) {
      next.isDefault = true;
      await next.save();
    }
  }

  res.json({ success: true, message: 'Address deleted.' });
});
