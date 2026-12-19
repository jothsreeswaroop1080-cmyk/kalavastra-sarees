import { Banner, ContactInquiry, NewsletterSubscriber } from '../models/StoreMeta.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { evaluateCoupon, getStoreSettingsDoc } from '../services/pricingService.js';
import { asyncHandler } from '../utils/errors.js';

export const getStorefrontBootstrap = asyncHandler(async (_req, res) => {
  const [settings, categories] = await Promise.all([
    getStoreSettingsDoc(),
    Category.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }),
  ]);

  res.json({ success: true, settings, categories });
});

export const getHomepageData = asyncHandler(async (_req, res) => {
  const baseProductQuery = {
    isPublished: true,
    isArchived: false,
    approvalStatus: 'approved',
  };

  const [
    settings,
    banners,
    categories,
    newArrivals,
    featured,
    bestSellers,
    trending,
    testimonials,
  ] = await Promise.all([
    getStoreSettingsDoc(),
    Banner.find({ isActive: true }).sort({ displayOrder: 1 }),
    Category.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }),
    Product.find({ ...baseProductQuery, isNewArrival: true })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(8),
    Product.find({ ...baseProductQuery, isFeatured: true })
      .populate('category', 'name slug')
      .sort({ updatedAt: -1 })
      .limit(8),
    Product.find({ ...baseProductQuery, isBestSeller: true })
      .populate('category', 'name slug')
      .sort({ soldCount: -1 })
      .limit(8),
    Product.find({ ...baseProductQuery, isTrending: true })
      .populate('category', 'name slug')
      .sort({ ratingAverage: -1 })
      .limit(4),
    Review.find({ isApproved: true, rating: { $gte: 4 } })
      .populate('user', 'name')
      .populate('product', 'name slug')
      .sort({ createdAt: -1 })
      .limit(6),
  ]);

  res.json({
    success: true,
    settings,
    heroBanners: banners.filter((b) => b.placement === 'hero'),
    promoBanners: banners.filter((b) => b.placement === 'promo'),
    categories,
    newArrivals,
    featured,
    bestSellers,
    trending,
    testimonials,
  });
});

export const submitContactInquiry = asyncHandler(async (req, res) => {
  const { name, email, phone, subject, message } = req.body;
  const inquiry = await ContactInquiry.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    phone: (phone || '').trim(),
    subject: subject.trim(),
    message: message.trim(),
  });
  res.status(201).json({
    success: true,
    message: 'Thank you for writing to KalaVastra. Our textile concierge will respond shortly.',
    inquiry,
  });
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').toLowerCase().trim();
  await NewsletterSubscriber.findOneAndUpdate(
    { email },
    { email, isActive: true },
    { upsert: true, new: true }
  );
  res.status(201).json({
    success: true,
    message: 'Welcome to the KalaVastra Loom Journal. You are subscribed.',
  });
});

export const validateCouponCode = asyncHandler(async (req, res) => {
  const { code, subtotal = 0 } = req.body;
  const result = await evaluateCoupon(code, Number(subtotal));
  res.json({
    success: true,
    code: result.coupon?.code || '',
    discountAmount: result.discountAmount,
    message: result.message,
  });
});

export const getDynamicSitemap = asyncHandler(async (_req, res) => {
  const siteUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
  const [products, categories] = await Promise.all([
    Product.find({ isPublished: true, isArchived: false, approvalStatus: 'approved' }).select('slug updatedAt'),
    Category.find({ isActive: true }).select('slug updatedAt'),
  ]);

  const staticPaths = [
    '/',
    '/shop',
    '/track-order',
    '/about',
    '/contact',
    '/faq',
    '/shipping-policy',
    '/return-policy',
    '/cancellation-policy',
    '/privacy-policy',
    '/terms',
  ];

  const urls = [
    ...staticPaths.map((p) => `<url><loc>${siteUrl}${p}</loc><changefreq>weekly</changefreq></url>`),
    ...categories.map(
      (c) =>
        `<url><loc>${siteUrl}/category/${c.slug}</loc><lastmod>${c.updatedAt.toISOString()}</lastmod></url>`
    ),
    ...products.map(
      (p) =>
        `<url><loc>${siteUrl}/product/${p.slug}</loc><lastmod>${p.updatedAt.toISOString()}</lastmod></url>`
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
  res.setHeader('Content-Type', 'application/xml');
  res.send(xml);
});
