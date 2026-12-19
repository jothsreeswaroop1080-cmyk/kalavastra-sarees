import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { Review } from '../models/Review.js';
import { Order } from '../models/Order.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const listPublicProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    subcategory,
    fabric,
    color,
    occasion,
    minPrice,
    maxPrice,
    inStock,
    featured,
    trending,
    newArrival,
    bestSeller,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {
    isPublished: true,
    isArchived: false,
    approvalStatus: 'approved',
  };

  if (category) {
    const catDoc = await Category.findOne({
      $or: [{ slug: String(category).toLowerCase() }, { _id: category.match(/^[0-9a-fA-F]{24}$/) ? category : null }],
    });
    if (catDoc) {
      filter.category = catDoc._id;
    } else {
      return res.json({
        success: true,
        products: [],
        pagination: { page: 1, limit: Number(limit), total: 0, totalPages: 0 },
        facets: { fabrics: [], colors: [], occasions: [] },
      });
    }
  }

  if (subcategory) filter.subcategory = new RegExp(`^${subcategory}$`, 'i');
  if (fabric) filter.fabric = new RegExp(fabric, 'i');
  if (color) filter.color = new RegExp(color, 'i');
  if (occasion) filter.occasion = new RegExp(occasion, 'i');
  if (inStock === 'true') filter.stock = { $gt: 0 };
  if (featured === 'true') filter.isFeatured = true;
  if (trending === 'true') filter.isTrending = true;
  if (newArrival === 'true') filter.isNewArrival = true;
  if (bestSeller === 'true') filter.isBestSeller = true;

  if (minPrice || maxPrice) {
    filter.sellingPrice = {};
    if (minPrice) filter.sellingPrice.$gte = Number(minPrice);
    if (maxPrice) filter.sellingPrice.$lte = Number(maxPrice);
  }

  if (search && String(search).trim()) {
    const term = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(term, 'i');
    filter.$or = [
      { name: regex },
      { description: regex },
      { fabric: regex },
      { color: regex },
      { occasion: regex },
      { design: regex },
      { sku: regex },
    ];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { sellingPrice: 1 },
    price_desc: { sellingPrice: -1 },
    popularity: { soldCount: -1, ratingAverage: -1 },
    rating: { ratingAverage: -1, ratingCount: -1 },
  };
  const sortBy = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [products, total, fabrics, colors, occasions] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sortBy)
      .skip(skip)
      .limit(limitNum),
    Product.countDocuments(filter),
    Product.distinct('fabric', { isPublished: true, isArchived: false, approvalStatus: 'approved' }),
    Product.distinct('color', { isPublished: true, isArchived: false, approvalStatus: 'approved' }),
    Product.distinct('occasion', { isPublished: true, isArchived: false, approvalStatus: 'approved' }),
  ]);

  res.json({
    success: true,
    products,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
    facets: {
      fabrics: fabrics.filter(Boolean).sort(),
      colors: colors.filter(Boolean).sort(),
      occasions: occasions.filter(Boolean).sort(),
    },
  });
});

export const getPublicProductBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const query = slug.match(/^[0-9a-fA-F]{24}$/) ? { _id: slug } : { slug };

  const product = await Product.findOne({
    ...query,
    isPublished: true,
    isArchived: false,
    approvalStatus: 'approved',
  }).populate('category', 'name slug');

  if (!product) {
    throw new AppError('Saree product not found.', 404);
  }

  const [reviews, relatedProducts] = await Promise.all([
    Review.find({ product: product._id, isApproved: true })
      .populate('user', 'name')
      .sort({ createdAt: -1 }),
    Product.find({
      _id: { $ne: product._id },
      category: product.category._id,
      isPublished: true,
      isArchived: false,
      approvalStatus: 'approved',
    })
      .populate('category', 'name slug')
      .limit(4),
  ]);

  res.json({
    success: true,
    product,
    reviews,
    relatedProducts,
  });
});

export const submitProductReview = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { rating, title, comment } = req.body;

  const product = await Product.findOne({
    _id: productId,
    isPublished: true,
    isArchived: false,
  });
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const verifiedOrder = await Order.findOne({
    user: req.user._id,
    'items.product': product._id,
    orderStatus: { $in: ['Delivered', 'Shipped', 'Confirmed', 'Placed'] },
  });

  const review = await Review.findOneAndUpdate(
    { product: product._id, user: req.user._id },
    {
      rating: Number(rating),
      title: (title || '').trim(),
      comment: comment.trim(),
      isVerifiedPurchase: Boolean(verifiedOrder),
      isApproved: true,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const stats = await Review.aggregate([
    { $match: { product: product._id, isApproved: true } },
    {
      $group: {
        _id: '$product',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  product.ratingAverage = stats[0] ? Math.round(stats[0].avg * 10) / 10 : 0;
  product.ratingCount = stats[0] ? stats[0].count : 0;
  await product.save();

  const populated = await Review.findById(review._id).populate('user', 'name');
  res.status(201).json({
    success: true,
    message: 'Thank you for sharing your review.',
    review: populated,
    ratingAverage: product.ratingAverage,
    ratingCount: product.ratingCount,
  });
});

export const handleImageUpload = asyncHandler(async (req, res) => {
  const files = req.files || [];
  if (files.length === 0) {
    throw new AppError('Please select at least one valid image file.', 400);
  }

  const uploaded = files.map((file, idx) => ({
    url: `/uploads/products/${file.filename}`,
    alt: file.originalname.replace(/\.[^.]+$/, ''),
    isPrimary: idx === 0,
  }));

  res.status(201).json({
    success: true,
    message: `${uploaded.length} image(s) uploaded.`,
    images: uploaded,
  });
});
