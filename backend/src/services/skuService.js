import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';

const CATEGORY_PREFIX_MAP = {
  'banarasi-sarees': 'BAN',
  'kanjivaram-sarees': 'KAN',
  'silk-sarees': 'SLK',
  'cotton-sarees': 'CTN',
  'designer-sarees': 'DSG',
  'traditional-sarees': 'TRD',
};

function derivePrefix(category) {
  if (!category) return 'SAR';
  if (category.slug && CATEGORY_PREFIX_MAP[category.slug]) {
    return CATEGORY_PREFIX_MAP[category.slug];
  }
  const letters = String(category.name || category.slug || 'SAR')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase();
  return (letters.slice(0, 3) || 'SAR').padEnd(3, 'X');
}

/**
 * Generates the next guaranteed-unique SKU for a given category (e.g., KV-SLK-012).
 * Scans all products (including archived and draft listings) so SKUs are never reused.
 */
export async function generateUniqueSku(categoryId) {
  const category = categoryId ? await Category.findById(categoryId).select('name slug') : null;
  const prefix = derivePrefix(category);
  const regex = new RegExp(`^KV-${prefix}-(\\d+)$`, 'i');

  const existing = await Product.find({ sku: regex }).select('sku').lean();
  let maxSeq = 0;
  for (const doc of existing) {
    const match = String(doc.sku).match(regex);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxSeq) maxSeq = num;
    }
  }

  let nextSeq = maxSeq + 1;
  while (true) {
    const candidate = `KV-${prefix}-${String(nextSeq).padStart(3, '0')}`;
    const taken = await Product.exists({ sku: candidate });
    if (!taken) return candidate;
    nextSeq += 1;
  }
}

export async function resolveProductSku(rawSku, categoryId, excludeProductId = null) {
  const trimmed = String(rawSku || '').trim().toUpperCase();
  if (!trimmed) {
    return generateUniqueSku(categoryId);
  }

  const conflict = await Product.exists({
    sku: trimmed,
    ...(excludeProductId ? { _id: { $ne: excludeProductId } } : {}),
  });

  if (conflict) {
    // Automatically fall back to next unique SKU if someone tries to reuse an existing code,
    // or caller can handle explicitly. Here we generate a guaranteed-unique SKU so duplicates cannot occur.
    return generateUniqueSku(categoryId);
  }

  return trimmed;
}
