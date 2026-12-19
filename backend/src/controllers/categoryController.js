import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { createSlug } from '../utils/helpers.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logActivity } from '../services/activityService.js';

export const listCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.query.all === 'true' && req.user?.role === 'admin';
  const filter = includeInactive ? {} : { isActive: true };
  const categories = await Category.find(filter).sort({ displayOrder: 1, name: 1 });

  const counts = await Product.aggregate([
    { $match: { isPublished: true, isArchived: false, approvalStatus: 'approved' } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const enriched = categories.map((cat) => ({
    ...cat.toObject(),
    productCount: countMap.get(String(cat._id)) || 0,
  }));

  res.json({ success: true, categories: enriched });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, image, subcategories = [], displayOrder = 0, isActive = true } = req.body;
  const slug = createSlug(name);

  const normalizedSubs = Array.isArray(subcategories)
    ? subcategories
        .filter((s) => (typeof s === 'string' ? s.trim() : s?.name?.trim()))
        .map((s) => {
          const subName = typeof s === 'string' ? s.trim() : s.name.trim();
          return { name: subName, slug: createSlug(subName) };
        })
    : [];

  const category = await Category.create({
    name: name.trim(),
    slug,
    description: description || '',
    image: image || '/images/sarees/banarasi-crimson.jpg',
    subcategories: normalizedSubs,
    displayOrder: Number(displayOrder) || 0,
    isActive: Boolean(isActive),
  });

  await logActivity({
    actor: req.user,
    action: 'category_created',
    entityType: 'Category',
    entityId: category._id,
    summary: `Created category "${category.name}"`,
  });

  res.status(201).json({ success: true, message: 'Category created.', category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new AppError('Category not found.', 404);

  const { name, description, image, subcategories, displayOrder, isActive } = req.body;
  if (name) {
    category.name = name.trim();
    category.slug = createSlug(name);
  }
  if (description !== undefined) category.description = description;
  if (image !== undefined) category.image = image;
  if (displayOrder !== undefined) category.displayOrder = Number(displayOrder) || 0;
  if (isActive !== undefined) category.isActive = Boolean(isActive);
  if (Array.isArray(subcategories)) {
    category.subcategories = subcategories
      .filter((s) => (typeof s === 'string' ? s.trim() : s?.name?.trim()))
      .map((s) => {
        const subName = typeof s === 'string' ? s.trim() : s.name.trim();
        return { name: subName, slug: createSlug(subName) };
      });
  }

  await category.save();
  res.json({ success: true, message: 'Category updated.', category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const linkedProducts = await Product.countDocuments({
    category: req.params.id,
    isArchived: false,
  });
  if (linkedProducts > 0) {
    throw new AppError(
      `Cannot delete category while ${linkedProducts} active product(s) belong to it. Deactivate it or move products first.`,
      400
    );
  }

  const deleted = await Category.findByIdAndDelete(req.params.id);
  if (!deleted) throw new AppError('Category not found.', 404);

  res.json({ success: true, message: 'Category deleted.' });
});
