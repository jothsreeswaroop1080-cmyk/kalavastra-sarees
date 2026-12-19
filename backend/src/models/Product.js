import mongoose from 'mongoose';

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    alt: { type: String, default: '' },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 180,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
    },
    shortDescription: {
      type: String,
      trim: true,
      default: '',
    },
    images: {
      type: [productImageSchema],
      default: [],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    subcategory: {
      type: String,
      trim: true,
      default: '',
    },
    originalPrice: {
      type: Number,
      required: [true, 'Original price is required'],
      min: 0,
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: 0,
      index: true,
    },
    discountPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 95,
    },
    fabric: {
      type: String,
      required: [true, 'Fabric is required'],
      trim: true,
      index: true,
    },
    color: {
      type: String,
      required: [true, 'Color is required'],
      trim: true,
      index: true,
    },
    design: {
      type: String,
      trim: true,
      default: '',
    },
    occasion: {
      type: String,
      required: [true, 'Occasion is required'],
      trim: true,
      index: true,
    },
    sareeLength: {
      type: String,
      trim: true,
      default: '5.5 meters (plus 0.8 meters unstitched blouse piece)',
    },
    blousePiece: {
      type: String,
      trim: true,
      default: 'Included (0.8m matching unstitched silk blouse)',
    },
    careInstructions: {
      type: String,
      trim: true,
      default: 'Dry clean only. Store wrapped in breathable muslin cloth away from direct sunlight.',
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
      index: true,
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0,
    },
    isFeatured: { type: Boolean, default: false, index: true },
    isTrending: { type: Boolean, default: false, index: true },
    isNewArrival: { type: Boolean, default: false, index: true },
    isBestSeller: { type: Boolean, default: false, index: true },
    approvalStatus: {
      type: String,
      enum: ['draft', 'pending_approval', 'approved', 'rejected'],
      default: 'draft',
      index: true,
    },
    isPublished: {
      type: Boolean,
      default: false,
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: {
      type: Date,
    },
    ratingAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    soldCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    seo: {
      metaTitle: { type: String, trim: true, default: '' },
      metaDescription: { type: String, trim: true, default: '' },
    },
  },
  { timestamps: true }
);

productSchema.pre('validate', function computeDiscount() {
  if (this.originalPrice > 0 && this.sellingPrice >= 0) {
    if (this.sellingPrice > this.originalPrice) {
      this.originalPrice = this.sellingPrice;
    }
    this.discountPercent = Math.round(
      ((this.originalPrice - this.sellingPrice) / this.originalPrice) * 100
    );
  }
});

productSchema.index({
  name: 'text',
  description: 'text',
  fabric: 'text',
  color: 'text',
  occasion: 'text',
  design: 'text',
  sku: 'text',
});

export const Product = mongoose.model('Product', productSchema);
