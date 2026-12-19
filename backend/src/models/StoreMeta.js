import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, trim: true, default: '' },
    eyebrow: { type: String, trim: true, default: '' },
    image: { type: String, required: true },
    ctaLabel: { type: String, trim: true, default: 'Explore Collection' },
    ctaLink: { type: String, trim: true, default: '/shop' },
    placement: {
      type: String,
      enum: ['hero', 'promo'],
      default: 'hero',
      index: true,
    },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

const storeSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    storeName: { type: String, default: 'KalaVastra' },
    tagline: { type: String, default: 'Handcrafted Indian Heritage Sarees' },
    announcementText: {
      type: String,
      default: 'Complimentary Pan-India Shipping on Orders Above ₹4,999  •  Cash on Delivery Available',
    },
    whatsappNumber: { type: String, default: '919876543210' },
    supportEmail: { type: String, default: 'care@kalavastra.in' },
    supportPhone: { type: String, default: '+91 98765 43210' },
    storeAddress: {
      type: String,
      default: '24 Heritage Loom House, Johari Bazaar Road, Jaipur, Rajasthan 302003, India',
    },
    instagramUrl: { type: String, default: 'https://instagram.com' },
    facebookUrl: { type: String, default: 'https://facebook.com' },
    pinterestUrl: { type: String, default: 'https://pinterest.com' },
    shippingCharge: { type: Number, default: 199, min: 0 },
    freeShippingThreshold: { type: Number, default: 4999, min: 0 },
    taxRatePercent: { type: Number, default: 5, min: 0, max: 28 },
    estimatedDeliveryDaysMin: { type: Number, default: 4 },
    estimatedDeliveryDaysMax: { type: Number, default: 7 },
    allowGuestCheckout: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const contactInquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['New', 'In Progress', 'Resolved'],
      default: 'New',
      index: true,
    },
    adminReply: { type: String, default: '' },
  },
  { timestamps: true }
);

const newsletterSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Banner = mongoose.model('Banner', bannerSchema);
export const StoreSettings = mongoose.model('StoreSettings', storeSettingsSchema);
export const ContactInquiry = mongoose.model('ContactInquiry', contactInquirySchema);
export const NewsletterSubscriber = mongoose.model('NewsletterSubscriber', newsletterSchema);
