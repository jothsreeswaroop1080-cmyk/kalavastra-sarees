import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Address } from '../models/Address.js';
import { Coupon } from '../models/Coupon.js';
import { Order } from '../models/Order.js';
import { Review } from '../models/Review.js';
import { ReturnRequest } from '../models/ReturnRequest.js';
import { StockHistory } from '../models/StockHistory.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { Notification } from '../models/Notification.js';
import { Banner, StoreSettings, ContactInquiry } from '../models/StoreMeta.js';
import { hashPassword } from '../utils/helpers.js';

import { fileURLToPath } from 'url';
import path from 'path';

export async function seedDatabase({ alreadyConnected = false } = {}) {
  if (!alreadyConnected) {
    await connectDatabase();
  }
  console.log('Connected to MongoDB. Resetting collections for clean demo seed...');

  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    Address.deleteMany({}),
    Coupon.deleteMany({}),
    Order.deleteMany({}),
    Review.deleteMany({}),
    ReturnRequest.deleteMany({}),
    StockHistory.deleteMany({}),
    ActivityLog.deleteMany({}),
    Notification.deleteMany({}),
    Banner.deleteMany({}),
    StoreSettings.deleteMany({}),
    ContactInquiry.deleteMany({}),
  ]);

  // 1. Store Settings
  await StoreSettings.create({
    key: 'default',
    storeName: 'KalaVastra',
    tagline: 'Handcrafted Indian Heritage Sarees',
    announcementText:
      'Complimentary Pan-India Delivery Above ₹4,999  •  Cash on Delivery Available  •  Silk Mark Inspired Handloom Craft',
    whatsappNumber: '919876543210',
    supportEmail: 'care@kalavastra.in',
    supportPhone: '+91 98765 43210',
    storeAddress:
      '24 Heritage Loom House, Johari Bazaar Road, Jaipur, Rajasthan 302003, India',
    shippingCharge: 199,
    freeShippingThreshold: 4999,
    taxRatePercent: 5,
    estimatedDeliveryDaysMin: 4,
    estimatedDeliveryDaysMax: 7,
    allowGuestCheckout: true,
  });

  // 2. Users (Admin, Uploader, Customers)
  const [adminHash, uploaderHash, customerHash] = await Promise.all([
    hashPassword('Admin@123'),
    hashPassword('Uploader@123'),
    hashPassword('Customer@123'),
  ]);

  const admin = await User.create({
    name: 'Meera Rathore',
    email: 'admin@kalavastra.in',
    phone: '+91 98765 43210',
    passwordHash: adminHash,
    role: 'admin',
  });

  const uploader = await User.create({
    name: 'Karan Dev Sharma',
    email: 'uploader@kalavastra.in',
    phone: '+91 98290 11223',
    passwordHash: uploaderHash,
    role: 'uploader',
    permissions: { canSetStock: true, canPublishDirectly: false },
  });

  const [ananya, priya, kavita, radhika] = await User.create([
    {
      name: 'Ananya Deshmukh',
      email: 'ananya@example.com',
      phone: '+91 98201 44556',
      passwordHash: customerHash,
      role: 'customer',
    },
    {
      name: 'Priya Nair',
      email: 'priya.nair@example.com',
      phone: '+91 98450 77889',
      passwordHash: customerHash,
      role: 'customer',
    },
    {
      name: 'Kavita Iyer',
      email: 'kavita.iyer@example.com',
      phone: '+91 98401 33442',
      passwordHash: customerHash,
      role: 'customer',
    },
    {
      name: 'Radhika Menon',
      email: 'radhika.menon@example.com',
      phone: '+91 98112 66778',
      passwordHash: customerHash,
      role: 'customer',
    },
  ]);

  // 3. Saved Addresses for primary demo customer
  await Address.create([
    {
      user: ananya._id,
      fullName: 'Ananya Deshmukh',
      phone: '+91 98201 44556',
      line1: 'Flat 604, Gulmohar Residency, Prabhat Road',
      line2: 'Deccan Gymkhana',
      landmark: 'Near Kamala Nehru Park',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411004',
      addressType: 'home',
      isDefault: true,
    },
    {
      user: ananya._id,
      fullName: 'Ananya Deshmukh',
      phone: '+91 98201 44556',
      line1: '12th Floor, One BKC Tower C',
      line2: 'Bandra Kurla Complex',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400051',
      addressType: 'work',
      isDefault: false,
    },
  ]);

  // 4. Categories (exact 6 categories requested)
  const categoriesData = [
    {
      name: 'Banarasi Sarees',
      slug: 'banarasi-sarees',
      description: 'Handwoven Varanasi Katan silk and Kadwa zari brocade heirlooms crafted on pit looms.',
      image: '/images/sarees/banarasi-crimson.jpg',
      subcategories: [
        { name: 'Katan Silk', slug: 'katan-silk' },
        { name: 'Organza Zari', slug: 'organza-zari' },
        { name: 'Bridal Brocade', slug: 'bridal-brocade' },
      ],
      displayOrder: 1,
    },
    {
      name: 'Kanjivaram Sarees',
      slug: 'kanjivaram-sarees',
      description: 'Authentic Kanchipuram mulberry silk sarees featuring korvai temple borders and pure zari pallus.',
      image: '/images/sarees/kanjivaram-mustard.jpg',
      subcategories: [
        { name: 'Korvai Silk', slug: 'korvai-silk' },
        { name: 'Temple Border', slug: 'temple-border' },
        { name: 'Bridal Kanjivaram', slug: 'bridal-kanjivaram' },
      ],
      displayOrder: 2,
    },
    {
      name: 'Silk Sarees',
      slug: 'silk-sarees',
      description: 'Lustrous Tussar, Raw Silk, and Mysore weaves curated for weddings and festive evenings.',
      image: '/images/sarees/silk-ivory-tussar.jpg',
      subcategories: [
        { name: 'Tussar Silk', slug: 'tussar-silk' },
        { name: 'Mulberry Silk', slug: 'mulberry-silk' },
        { name: 'Raw Silk', slug: 'raw-silk' },
      ],
      displayOrder: 3,
    },
    {
      name: 'Cotton Sarees',
      slug: 'cotton-sarees',
      description: 'Breathable handloom Chanderi, Jamdani, and Maheshwari cotton drapes for timeless daytime grace.',
      image: '/images/sarees/cotton-sage-chanderi.jpg',
      subcategories: [
        { name: 'Chanderi Cotton', slug: 'chanderi-cotton' },
        { name: 'Jamdani Handloom', slug: 'jamdani-handloom' },
        { name: 'Maheshwari Cotton', slug: 'maheshwari-cotton' },
      ],
      displayOrder: 4,
    },
    {
      name: 'Designer Sarees',
      slug: 'designer-sarees',
      description: 'Contemporary silhouettes pairing handloom textiles with refined artisanal surface ornamentation.',
      image: '/images/sarees/designer-dusty-rose.jpg',
      subcategories: [
        { name: 'Festive Couture', slug: 'festive-couture' },
        { name: 'Reception Drapes', slug: 'reception-drapes' },
      ],
      displayOrder: 5,
    },
    {
      name: 'Traditional Sarees',
      slug: 'traditional-sarees',
      description: 'Regional heritage weaves inspired by Paithani, Patola, and temple iconography across India.',
      image: '/images/sarees/traditional-peacock-blue.jpg',
      subcategories: [
        { name: 'Paithani Weave', slug: 'paithani-weave' },
        { name: 'Heirloom Zari', slug: 'heirloom-zari' },
      ],
      displayOrder: 6,
    },
  ];

  const categories = await Category.create(categoriesData);
  const catMap = Object.fromEntries(categories.map((c) => [c.slug, c._id]));

  // 5. Banners
  await Banner.create([
    {
      eyebrow: 'AUTUMN — WEDDING HEIRLOOMS 2026',
      title: 'The Royal Varanasi & Kanchipuram Edit',
      subtitle:
        'Discover handwoven Katan silk, Korvai temple borders, and luminous antique zari sarees crafted directly with master weaving families.',
      image: '/images/sarees/hero-banarasi-crimson.jpg',
      ctaLabel: 'Explore Bridal & Festive Sarees',
      ctaLink: '/shop',
      placement: 'hero',
      displayOrder: 1,
      isActive: true,
    },
    {
      eyebrow: 'PURE MULBERRY HANDLOOM',
      title: 'Kanjivaram Temple Zari Mastery',
      subtitle:
        'Three-ply mulberry silk woven in Kanchipuram with traditional Annapakshi and peacock motifs, finished with hand-twisted tassels.',
      image: '/images/sarees/hero-kanjivaram-emerald.jpg',
      ctaLabel: 'Shop Kanjivaram Collection',
      ctaLink: '/category/kanjivaram-sarees',
      placement: 'hero',
      displayOrder: 2,
      isActive: true,
    },
    {
      eyebrow: 'CRAFT PROVENANCE',
      title: 'From Master Pit Looms to Your Wardrobe',
      subtitle:
        'Every KalaVastra drape takes between 18 and 45 days of dedicated handloom weaving, inspected thread by thread before dispatch.',
      image: '/images/sarees/banner-handloom-craft.jpg',
      ctaLabel: 'Read Our Heritage Story',
      ctaLink: '/about',
      placement: 'promo',
      displayOrder: 1,
      isActive: true,
    },
  ]);

  // 6. Products (12 Approved Published + 2 Pending Approval + 1 Rejected + 1 Draft)
  const publishedProductsData = [
    {
      name: 'Sindoori Katan Banarasi Bridal Zari Saree',
      slug: 'sindoori-katan-banarasi-bridal-zari-saree',
      sku: 'KV-BAN-001',
      shortDescription: 'Pure Katan mulberry silk in deep bridal crimson with all-over antique gold floral jaal.',
      description:
        'Woven on traditional pit looms in Varanasi, the Sindoori Katan Banarasi saree features luminous pure mulberry silk enriched with intricate shikargah and floral jaal zari motifs. The richly woven brocade pallu and classic border lend unmistakable bridal grandeur while remaining fluid and comfortable to drape through long wedding rituals.',
      images: [
        { url: '/images/sarees/banarasi-crimson.jpg', alt: 'Sindoori Katan Banarasi Bridal Saree full drape', isPrimary: true },
        { url: '/images/sarees/banarasi-crimson-detail.jpg', alt: 'Antique gold zari pallu detail', isPrimary: false },
        { url: '/images/sarees/banarasi-haveli-portrait.jpg', alt: 'Editorial styling in sandstone courtyard', isPrimary: false },
      ],
      category: catMap['banarasi-sarees'],
      subcategory: 'Katan Silk',
      originalPrice: 24500,
      sellingPrice: 19800,
      fabric: 'Pure Katan Silk',
      color: 'Deep Maroon',
      design: 'Kadwa Floral Jaal Zari',
      occasion: 'Wedding',
      sareeLength: '5.5 meters (plus 0.85m matching unstitched silk blouse)',
      blousePiece: 'Included — Deep maroon Katan silk with woven zari sleeve border',
      careInstructions: 'Dry clean only. Refold along alternate creases every 3 months and wrap in unbleached muslin.',
      stock: 9,
      lowStockThreshold: 4,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: true,
      isTrending: true,
      soldCount: 42,
      ratingAverage: 4.9,
      ratingCount: 3,
    },
    {
      name: 'Haldi Swarna Kanjivaram Korvai Silk Saree',
      slug: 'haldi-swarna-kanjivaram-korvai-silk-saree',
      sku: 'KV-KAN-002',
      shortDescription: 'Turmeric gold checked Kanjivaram silk paired with a contrasting deep burgundy temple border.',
      description:
        'An heirloom South Indian Kanjivaram crafted using authentic three-shuttle Korvai weaving. The warm turmeric-gold body carries crisp kattam checks, framed by a deep wine-burgundy temple border adorned with Annapakshi and yali motifs in antique gold zari.',
      images: [
        { url: '/images/sarees/kanjivaram-mustard.jpg', alt: 'Haldi Swarna Kanjivaram silk saree', isPrimary: true },
        { url: '/images/sarees/kanjivaram-mustard-detail.jpg', alt: 'Korvai temple border zari detail', isPrimary: false },
      ],
      category: catMap['kanjivaram-sarees'],
      subcategory: 'Korvai Silk',
      originalPrice: 28900,
      sellingPrice: 23500,
      fabric: 'Pure Mulberry Silk',
      color: 'Mustard Gold',
      design: 'Kattam Checks & Temple Korvai',
      occasion: 'Wedding',
      sareeLength: '5.5 meters (plus 0.85m contrast burgundy blouse piece)',
      blousePiece: 'Included — Contrast burgundy mulberry silk with gold zari border',
      stock: 6,
      lowStockThreshold: 3,
      isFeatured: true,
      isBestSeller: true,
      isTrending: true,
      soldCount: 37,
      ratingAverage: 4.8,
      ratingCount: 2,
    },
    {
      name: 'Maragatham Emerald Kanjivaram Peacock Zari Saree',
      slug: 'maragatham-emerald-kanjivaram-peacock-zari-saree',
      sku: 'KV-KAN-003',
      shortDescription: 'Forest emerald pure Kanjivaram silk woven with golden Mayil chakram motifs and grand pallu.',
      description:
        'Named after the prized emerald gem, Maragatham pairs deep forest green mulberry silk with finely spaced golden peacock and mango paisley buttas. Finished with hand-knotted silk tassels along a heavily brocaded temple pallu.',
      images: [
        { url: '/images/sarees/kanjivaram-emerald-flatlay.jpg', alt: 'Emerald Kanjivaram saree flatlay', isPrimary: true },
        { url: '/images/sarees/kanjivaram-emerald-detail.jpg', alt: 'Emerald zari peacock pallu closeup', isPrimary: false },
      ],
      category: catMap['kanjivaram-sarees'],
      subcategory: 'Bridal Kanjivaram',
      originalPrice: 31500,
      sellingPrice: 26400,
      fabric: 'Pure Mulberry Silk',
      color: 'Emerald Green',
      design: 'Mayil Peacock & Mango Paisley Butta',
      occasion: 'Wedding',
      stock: 3,
      lowStockThreshold: 4,
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: true,
      soldCount: 29,
      ratingAverage: 5.0,
      ratingCount: 2,
    },
    {
      name: 'Chandni Ivory Tussar Zari Handloom Silk Saree',
      slug: 'chandni-ivory-tussar-zari-handloom-silk-saree',
      sku: 'KV-SLK-004',
      shortDescription: 'Luminous warm ivory Tussar silk featuring subtle antique gold lotus butis and tissue border.',
      description:
        'Understated elegance defines the Chandni Tussar silk saree. Spun from naturally textured Bhagalpuri Tussar yarns in a rich warm ivory hue, it carries delicate handwoven gold zari floral motifs and a wide muted-gold pallu ideal for morning ceremonies, receptions, and formal gatherings.',
      images: [
        { url: '/images/sarees/silk-ivory-tussar.jpg', alt: 'Chandni Ivory Tussar silk saree drape', isPrimary: true },
        { url: '/images/sarees/silk-ivory-detail.jpg', alt: 'Tussar silk zari tissue border detail', isPrimary: false },
      ],
      category: catMap['silk-sarees'],
      subcategory: 'Tussar Silk',
      originalPrice: 14800,
      sellingPrice: 11900,
      fabric: 'Pure Tussar Silk',
      color: 'Warm Ivory',
      design: 'Woven Lotus Buti & Tissue Border',
      occasion: 'Festive',
      sareeLength: '5.5 meters (plus 0.8m antique olive-gold silk blouse piece)',
      blousePiece: 'Included — Contrast antique olive-gold raw silk blouse piece',
      stock: 14,
      lowStockThreshold: 5,
      isFeatured: true,
      isNewArrival: true,
      isTrending: true,
      soldCount: 31,
      ratingAverage: 4.8,
      ratingCount: 2,
    },
    {
      name: 'Pista Chanderi Handloom Cotton Silk Saree',
      slug: 'pista-chanderi-handloom-cotton-silk-saree',
      sku: 'KV-CTN-005',
      shortDescription: 'Featherlight sage-green Chanderi cotton silk accented with subtle gold zari coin motifs.',
      description:
        'Handwoven in Chanderi, Madhya Pradesh, this airy sage-green saree combines fine cotton weft with a subtle silk warp for natural sheen and breathability. Adorned with spaced ashrafi floral butis and a refined tissue zari border for effortless daytime grace.',
      images: [
        { url: '/images/sarees/cotton-sage-chanderi.jpg', alt: 'Sage green Chanderi cotton silk saree', isPrimary: true },
        { url: '/images/sarees/cotton-sage-detail.jpg', alt: 'Chanderi gold zari tissue border detail', isPrimary: false },
      ],
      category: catMap['cotton-sarees'],
      subcategory: 'Chanderi Cotton',
      originalPrice: 7800,
      sellingPrice: 6250,
      fabric: 'Chanderi Cotton Silk',
      color: 'Sage Green',
      design: 'Ashrafi Buti & Zari Tissue Border',
      occasion: 'Casual Festive',
      careInstructions: 'Gentle cold hand wash separately or dry clean. Steam iron on low heat.',
      stock: 18,
      lowStockThreshold: 5,
      isNewArrival: true,
      isBestSeller: true,
      isTrending: true,
      soldCount: 48,
      ratingAverage: 4.7,
      ratingCount: 2,
    },
    {
      name: 'Neelambari Royal Peacock Traditional Silk Saree',
      slug: 'neelambari-royal-peacock-traditional-silk-saree',
      sku: 'KV-TRD-006',
      shortDescription: 'Deep peacock sapphire heritage silk with ornate golden peacock motifs and temple zari border.',
      description:
        'Inspired by classical Deccan and temple weaving traditions, the Neelambari saree showcases a captivating royal sapphire body embellished with handwoven peacock and paisley motifs. The broad antique gold pallu drapes with regal poise.',
      images: [
        { url: '/images/sarees/traditional-peacock-blue.jpg', alt: 'Neelambari Peacock Blue silk saree', isPrimary: true },
        { url: '/images/sarees/traditional-peacock-detail.jpg', alt: 'Peacock blue zari weave closeup', isPrimary: false },
      ],
      category: catMap['traditional-sarees'],
      subcategory: 'Paithani Weave',
      originalPrice: 22000,
      sellingPrice: 17900,
      fabric: 'Pure Mulberry Silk',
      color: 'Peacock Blue',
      design: 'Muniya Peacock & Temple Zari',
      occasion: 'Festive',
      stock: 7,
      lowStockThreshold: 4,
      isFeatured: true,
      isBestSeller: true,
      soldCount: 25,
      ratingAverage: 4.9,
      ratingCount: 1,
    },
    {
      name: 'Gulab Zari Designer Rose Silk Couture Saree',
      slug: 'gulab-zari-designer-rose-silk-couture-saree',
      sku: 'KV-DSG-007',
      shortDescription: 'Dusty rose heirloom silk drape with sculpted antique gold weave for contemporary receptions.',
      description:
        'A refined blend of modern pastel romance and heritage handloom artistry. Woven in soft dusty rose silk with luminous gold geometric brocade across the pallu and delicate floral motifs along the pleats.',
      images: [
        { url: '/images/sarees/designer-dusty-rose.jpg', alt: 'Dusty Rose designer silk saree', isPrimary: true },
        { url: '/images/sarees/designer-rose-detail.jpg', alt: 'Dusty rose antique gold pallu detail', isPrimary: false },
      ],
      category: catMap['designer-sarees'],
      subcategory: 'Reception Drapes',
      originalPrice: 19500,
      sellingPrice: 15600,
      fabric: 'Mulberry Silk Blend',
      color: 'Dusty Rose',
      design: 'Contemporary Zari Brocade',
      occasion: 'Reception',
      stock: 11,
      lowStockThreshold: 4,
      isNewArrival: true,
      isFeatured: true,
      soldCount: 19,
      ratingAverage: 4.6,
      ratingCount: 1,
    },
    {
      name: 'Jamuni Royale Designer Plum Zari Saree',
      slug: 'jamuni-royale-designer-plum-zari-saree',
      sku: 'KV-DSG-008',
      shortDescription: 'Deep wine-plum evening silk accented with heirloom gold temple border and woven pallu.',
      description:
        'Crafted for twilight sangeets and winter wedding receptions, Jamuni Royale brings rich plum-wine silk together with finely detailed antique gold zari weaving and hand-finished tassels.',
      images: [
        { url: '/images/sarees/designer-royal-plum.jpg', alt: 'Jamuni Royale wine plum saree', isPrimary: true },
        { url: '/images/sarees/designer-plum-detail.jpg', alt: 'Wine plum gold zari pallu detail', isPrimary: false },
      ],
      category: catMap['designer-sarees'],
      subcategory: 'Festive Couture',
      originalPrice: 21500,
      sellingPrice: 16900,
      fabric: 'Pure Silk',
      color: 'Royal Plum',
      design: 'Heirloom Zari Medallions',
      occasion: 'Evening Party',
      stock: 2,
      lowStockThreshold: 4,
      isFeatured: true,
      soldCount: 22,
      ratingAverage: 4.8,
      ratingCount: 1,
    },
    {
      name: 'Neelam Indigo Handloom Cotton Zari Saree',
      slug: 'neelam-indigo-handloom-cotton-zari-saree',
      sku: 'KV-CTN-009',
      shortDescription: 'Natural indigo handloom weave with golden border motifs for graceful work and festive wear.',
      description:
        'Woven from fine combed handloom yarns dyed in deep botanical indigo, Neelam celebrates everyday luxury with crisp pleats, breathable drape, and traditional antique gold border work.',
      images: [
        { url: '/images/sarees/cotton-indigo-jamdani.jpg', alt: 'Indigo handloom cotton zari saree', isPrimary: true },
        { url: '/images/sarees/cotton-indigo-detail.jpg', alt: 'Indigo zari weave closeup', isPrimary: false },
      ],
      category: catMap['cotton-sarees'],
      subcategory: 'Jamdani Handloom',
      originalPrice: 6400,
      sellingPrice: 4850,
      fabric: 'Handloom Cotton',
      color: 'Indigo Blue',
      design: 'Woven Motif & Zari Selvedge',
      occasion: 'Workwear & Daytime',
      careInstructions: 'Cold gentle wash with mild liquid detergent. Dry in shade.',
      stock: 22,
      lowStockThreshold: 5,
      isNewArrival: true,
      soldCount: 34,
      ratingAverage: 4.7,
      ratingCount: 1,
    },
    {
      name: 'Rajwada Crimson Heritage Banarasi Brocade Saree',
      slug: 'rajwada-crimson-heritage-banarasi-brocade-saree',
      sku: 'KV-BAN-010',
      shortDescription: 'Regal bridal crimson Banarasi brocade with intricate jangla floral vines and wide pallu.',
      description:
        'A collector-grade Varanasi heirloom designed for bridal trousseaus. The dense jangla floral pattern shimmers in tested antique gold zari over a supple crimson Katan silk foundation.',
      images: [
        { url: '/images/sarees/banarasi-haveli-portrait.jpg', alt: 'Rajwada Crimson Banarasi Saree', isPrimary: true },
        { url: '/images/sarees/banarasi-haveli-detail.jpg', alt: 'Rajwada Banarasi brocade closeup', isPrimary: false },
        { url: '/images/sarees/banarasi-crimson.jpg', alt: 'Studio full drape view', isPrimary: false },
      ],
      category: catMap['banarasi-sarees'],
      subcategory: 'Bridal Brocade',
      originalPrice: 32000,
      sellingPrice: 27500,
      fabric: 'Pure Katan Silk',
      color: 'Crimson Red',
      design: 'Jangla Brocade Zari',
      occasion: 'Bridal',
      stock: 5,
      lowStockThreshold: 3,
      isBestSeller: true,
      isFeatured: true,
      soldCount: 28,
      ratingAverage: 5.0,
      ratingCount: 1,
    },
    {
      name: 'Kesar Bhagalpuri Raw Silk Festive Saree',
      slug: 'kesar-bhagalpuri-raw-silk-festive-saree',
      sku: 'KV-SLK-011',
      shortDescription: 'Warm golden-ivory woven raw silk with minimalist zari edging for timeless celebrations.',
      description:
        'Tailored for discerning lovers of natural textures, Kesar pairs hand-reeled raw silk with understated antique gold zari accents that catch daylight effortlessly.',
      images: [
        { url: '/images/sarees/silk-ivory-tussar.jpg', alt: 'Kesar Raw Silk Festive Saree', isPrimary: true },
        { url: '/images/sarees/silk-ivory-detail.jpg', alt: 'Raw silk zari border detail', isPrimary: false },
      ],
      category: catMap['silk-sarees'],
      subcategory: 'Raw Silk',
      originalPrice: 11200,
      sellingPrice: 8950,
      fabric: 'Raw Silk',
      color: 'Champagne Ivory',
      design: 'Minimalist Woven Border',
      occasion: 'Puja & Daytime',
      stock: 12,
      lowStockThreshold: 4,
      isNewArrival: true,
      soldCount: 16,
      ratingAverage: 4.5,
      ratingCount: 0,
    },
    {
      name: 'Deccan Temple Gold Traditional Kanjivaram Drape',
      slug: 'deccan-temple-gold-traditional-kanjivaram-drape',
      sku: 'KV-TRD-012',
      shortDescription: 'Classic turmeric gold and maroon temple border heritage silk woven for auspicious occasions.',
      description:
        'Honouring centuries-old South Indian temple iconography, this vibrant gold and deep maroon silk saree delivers structured pleats and luminous zari sheen.',
      images: [
        { url: '/images/sarees/kanjivaram-mustard.jpg', alt: 'Deccan Temple Gold Saree', isPrimary: true },
        { url: '/images/sarees/kanjivaram-mustard-detail.jpg', alt: 'Temple border detail', isPrimary: false },
      ],
      category: catMap['traditional-sarees'],
      subcategory: 'Heirloom Zari',
      originalPrice: 25500,
      sellingPrice: 21200,
      fabric: 'Pure Mulberry Silk',
      color: 'Turmeric Gold',
      design: 'Temple Gopuram Border',
      occasion: 'Wedding',
      stock: 4,
      lowStockThreshold: 4,
      isBestSeller: true,
      soldCount: 21,
      ratingAverage: 4.8,
      ratingCount: 0,
    },
  ];

  const publishedProducts = await Product.create(
    publishedProductsData.map((p) => ({
      ...p,
      approvalStatus: 'approved',
      isPublished: true,
      submittedBy: admin._id,
      reviewedBy: admin._id,
      reviewedAt: new Date(Date.now() - 10 * 86400000),
    }))
  );

  // Uploader submissions in Pending Approval, Rejected, and Draft states for live demo!
  const uploaderSubmissions = await Product.create([
    {
      name: 'Varanasi Meenakari Emerald Tissue Saree',
      slug: 'varanasi-meenakari-emerald-tissue-saree',
      sku: 'KV-UPL-101',
      shortDescription: 'Handwoven emerald silk tissue saree with delicate gold zari border submitted for review.',
      description:
        'Submitted by catalogue team: Pure mulberry silk warp interwoven with fine gold zari weft in deep emerald green. Features peacock motifs and a rich temple pallu.',
      images: [
        { url: '/images/sarees/kanjivaram-emerald-flatlay.jpg', alt: 'Emerald tissue saree', isPrimary: true },
        { url: '/images/sarees/kanjivaram-emerald-detail.jpg', alt: 'Zari border detail', isPrimary: false },
      ],
      category: catMap['banarasi-sarees'],
      subcategory: 'Organza Zari',
      originalPrice: 23000,
      sellingPrice: 18900,
      fabric: 'Pure Silk Tissue',
      color: 'Emerald Green',
      design: 'Meenakari Floral Zari',
      occasion: 'Wedding',
      stock: 6,
      approvalStatus: 'pending_approval',
      isPublished: false,
      submittedBy: uploader._id,
    },
    {
      name: 'Maheshwari Ivory Gold Festive Cotton Saree',
      slug: 'maheshwari-ivory-gold-festive-cotton-saree',
      sku: 'KV-UPL-102',
      shortDescription: 'Lightweight ivory Maheshwari handloom weave with classic zari selvedge.',
      description:
        'Breathable Maheshwari cotton-silk blend woven in soft cream ivory with delicate gold motifs and traditional Narmada wave border. Ideal for daytime celebrations.',
      images: [
        { url: '/images/sarees/silk-ivory-tussar.jpg', alt: 'Maheshwari Ivory Cotton Saree', isPrimary: true },
      ],
      category: catMap['cotton-sarees'],
      subcategory: 'Maheshwari Cotton',
      originalPrice: 7200,
      sellingPrice: 5800,
      fabric: 'Maheshwari Cotton Silk',
      color: 'Ivory Cream',
      design: 'Narmada Wave Zari Border',
      occasion: 'Casual Festive',
      stock: 15,
      approvalStatus: 'pending_approval',
      isPublished: false,
      submittedBy: uploader._id,
    },
    {
      name: 'Shahi Gulab Designer Zari Evening Saree',
      slug: 'shahi-gulab-designer-zari-evening-saree',
      sku: 'KV-UPL-103',
      shortDescription: 'Rose silk festive saree awaiting updated care details and additional pallu photo.',
      description:
        'Soft rose-pink woven festive silk saree designed for cocktail and reception evenings with antique gold border detailing.',
      images: [
        { url: '/images/sarees/designer-dusty-rose.jpg', alt: 'Shahi Gulab Saree', isPrimary: true },
      ],
      category: catMap['designer-sarees'],
      subcategory: 'Reception Drapes',
      originalPrice: 18500,
      sellingPrice: 14900,
      fabric: 'Mulberry Silk',
      color: 'Dusty Rose',
      design: 'Woven Floral Border',
      occasion: 'Reception',
      stock: 8,
      approvalStatus: 'rejected',
      isPublished: false,
      rejectionReason:
        'Please add the close-up pallu photograph and clarify blouse piece fabric length before resubmitting.',
      submittedBy: uploader._id,
      reviewedBy: admin._id,
      reviewedAt: new Date(Date.now() - 2 * 86400000),
    },
    {
      name: 'Indigo Heritage Jamdani Loom Saree (Draft)',
      slug: 'indigo-heritage-jamdani-loom-saree-draft',
      sku: 'KV-UPL-104',
      shortDescription: 'Draft listing for upcoming monsoon handloom cotton edit.',
      description:
        'Fine handspun indigo cotton saree with geometric jamdani weaving along the border and pallu. Pricing and final measurements being confirmed with the loom cluster.',
      images: [
        { url: '/images/sarees/cotton-indigo-jamdani.jpg', alt: 'Indigo Jamdani Draft', isPrimary: true },
      ],
      category: catMap['cotton-sarees'],
      subcategory: 'Jamdani Handloom',
      originalPrice: 6900,
      sellingPrice: 5400,
      fabric: 'Handloom Cotton',
      color: 'Indigo Blue',
      design: 'Jamdani Geometric Weave',
      occasion: 'Daytime',
      stock: 10,
      approvalStatus: 'draft',
      isPublished: false,
      submittedBy: uploader._id,
    },
  ]);

  // 7. Coupons
  const now = new Date();
  await Coupon.create([
    {
      code: 'HERITAGE10',
      description: '10% off (up to ₹2,500) on handloom orders above ₹3,500',
      discountType: 'percentage',
      discountValue: 10,
      minOrderAmount: 3500,
      maxDiscountAmount: 2500,
      validFrom: new Date(now.getTime() - 30 * 86400000),
      validUntil: new Date(now.getTime() + 180 * 86400000),
      usageLimit: 500,
      usedCount: 14,
      isActive: true,
    },
    {
      code: 'FESTIVE500',
      description: 'Flat ₹500 off on orders above ₹2,500',
      discountType: 'fixed',
      discountValue: 500,
      minOrderAmount: 2500,
      maxDiscountAmount: null,
      validFrom: new Date(now.getTime() - 15 * 86400000),
      validUntil: new Date(now.getTime() + 120 * 86400000),
      usageLimit: 250,
      usedCount: 8,
      isActive: true,
    },
  ]);

  // 8. Historical COD Orders (Realistic multi-day sales data for dashboard charts & reports)
  const p = publishedProducts;
  const daysAgo = (n) => new Date(Date.now() - n * 86400000);

  const seededOrders = await Order.create([
    {
      orderNumber: 'KV-261206-A1B2',
      user: ananya._id,
      guestEmail: ananya.email,
      items: [
        {
          product: p[0]._id,
          name: p[0].name,
          slug: p[0].slug,
          sku: p[0].sku,
          image: p[0].images[0].url,
          price: p[0].sellingPrice,
          originalPrice: p[0].originalPrice,
          quantity: 1,
          lineTotal: p[0].sellingPrice,
        },
      ],
      shippingAddress: {
        fullName: 'Ananya Deshmukh',
        phone: '+91 98201 44556',
        line1: 'Flat 604, Gulmohar Residency, Prabhat Road',
        city: 'Pune',
        state: 'Maharashtra',
        postalCode: '411004',
      },
      subtotal: 19800,
      discountAmount: 1980,
      couponCode: 'HERITAGE10',
      shippingCharge: 0,
      taxAmount: 891,
      totalAmount: 18711,
      paymentMethod: 'COD',
      paymentStatus: 'Collected',
      orderStatus: 'Delivered',
      courierName: 'Blue Dart Express',
      trackingNumber: 'BD782940112IN',
      estimatedDeliveryDate: daysAgo(7),
      codCollectedAt: daysAgo(7),
      codCollectedBy: admin._id,
      statusHistory: [
        { status: 'Placed', note: 'COD order placed', updatedAt: daysAgo(13) },
        { status: 'Confirmed', note: 'Quality check passed and confirmed', updatedBy: admin._id, updatedAt: daysAgo(12) },
        { status: 'Shipped', note: 'Dispatched via Blue Dart Express', updatedBy: admin._id, updatedAt: daysAgo(10) },
        { status: 'Delivered', note: 'Delivered and COD collected', updatedBy: admin._id, updatedAt: daysAgo(7) },
      ],
      createdAt: daysAgo(13),
    },
    {
      orderNumber: 'KV-261210-C3D4',
      user: priya._id,
      guestEmail: priya.email,
      items: [
        {
          product: p[1]._id,
          name: p[1].name,
          slug: p[1].slug,
          sku: p[1].sku,
          image: p[1].images[0].url,
          price: p[1].sellingPrice,
          originalPrice: p[1].originalPrice,
          quantity: 1,
          lineTotal: p[1].sellingPrice,
        },
      ],
      shippingAddress: {
        fullName: 'Priya Nair',
        phone: '+91 98450 77889',
        line1: '18 Indiranagar 100 Feet Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
      },
      subtotal: 23500,
      discountAmount: 0,
      shippingCharge: 0,
      taxAmount: 1175,
      totalAmount: 24675,
      paymentMethod: 'COD',
      paymentStatus: 'Collected',
      orderStatus: 'Delivered',
      courierName: 'Delhivery Surface',
      trackingNumber: 'DLV440918221',
      estimatedDeliveryDate: daysAgo(4),
      codCollectedAt: daysAgo(4),
      codCollectedBy: admin._id,
      statusHistory: [
        { status: 'Placed', note: 'COD order placed', updatedAt: daysAgo(9) },
        { status: 'Confirmed', note: 'Order confirmed', updatedBy: admin._id, updatedAt: daysAgo(8) },
        { status: 'Shipped', note: 'Handed to Delhivery', updatedBy: admin._id, updatedAt: daysAgo(7) },
        { status: 'Delivered', note: 'Delivered and COD cash settled', updatedBy: admin._id, updatedAt: daysAgo(4) },
      ],
      createdAt: daysAgo(9),
    },
    {
      orderNumber: 'KV-261214-E5F6',
      user: ananya._id,
      guestEmail: ananya.email,
      items: [
        {
          product: p[4]._id,
          name: p[4].name,
          slug: p[4].slug,
          sku: p[4].sku,
          image: p[4].images[0].url,
          price: p[4].sellingPrice,
          originalPrice: p[4].originalPrice,
          quantity: 1,
          lineTotal: p[4].sellingPrice,
        },
        {
          product: p[3]._id,
          name: p[3].name,
          slug: p[3].slug,
          sku: p[3].sku,
          image: p[3].images[0].url,
          price: p[3].sellingPrice,
          originalPrice: p[3].originalPrice,
          quantity: 1,
          lineTotal: p[3].sellingPrice,
        },
      ],
      shippingAddress: {
        fullName: 'Ananya Deshmukh',
        phone: '+91 98201 44556',
        line1: 'Flat 604, Gulmohar Residency, Prabhat Road',
        city: 'Pune',
        state: 'Maharashtra',
        postalCode: '411004',
      },
      subtotal: 18150,
      discountAmount: 500,
      couponCode: 'FESTIVE500',
      shippingCharge: 0,
      taxAmount: 883,
      totalAmount: 18533,
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      orderStatus: 'Shipped',
      courierName: 'Blue Dart Express',
      trackingNumber: 'BD990123455IN',
      estimatedDeliveryDate: new Date(Date.now() + 2 * 86400000),
      statusHistory: [
        { status: 'Placed', note: 'COD order placed', updatedAt: daysAgo(5) },
        { status: 'Confirmed', note: 'Packed in heirloom muslin box', updatedBy: admin._id, updatedAt: daysAgo(4) },
        { status: 'Shipped', note: 'Dispatched from Jaipur atelier', updatedBy: admin._id, updatedAt: daysAgo(2) },
      ],
      createdAt: daysAgo(5),
    },
    {
      orderNumber: 'KV-261217-G7H8',
      user: kavita._id,
      guestEmail: kavita.email,
      items: [
        {
          product: p[2]._id,
          name: p[2].name,
          slug: p[2].slug,
          sku: p[2].sku,
          image: p[2].images[0].url,
          price: p[2].sellingPrice,
          originalPrice: p[2].originalPrice,
          quantity: 1,
          lineTotal: p[2].sellingPrice,
        },
      ],
      shippingAddress: {
        fullName: 'Kavita Iyer',
        phone: '+91 98401 33442',
        line1: '42 Boat Club Road, RA Puram',
        city: 'Chennai',
        state: 'Tamil Nadu',
        postalCode: '600028',
      },
      subtotal: 26400,
      discountAmount: 0,
      shippingCharge: 0,
      taxAmount: 1320,
      totalAmount: 27720,
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      orderStatus: 'Confirmed',
      estimatedDeliveryDate: new Date(Date.now() + 5 * 86400000),
      statusHistory: [
        { status: 'Placed', note: 'COD order placed', updatedAt: daysAgo(2) },
        { status: 'Confirmed', note: 'Verified with customer for COD dispatch', updatedBy: admin._id, updatedAt: daysAgo(1) },
      ],
      createdAt: daysAgo(2),
    },
    {
      orderNumber: 'KV-261218-J9K0',
      user: radhika._id,
      guestEmail: radhika.email,
      items: [
        {
          product: p[5]._id,
          name: p[5].name,
          slug: p[5].slug,
          sku: p[5].sku,
          image: p[5].images[0].url,
          price: p[5].sellingPrice,
          originalPrice: p[5].originalPrice,
          quantity: 1,
          lineTotal: p[5].sellingPrice,
        },
      ],
      shippingAddress: {
        fullName: 'Radhika Menon',
        phone: '+91 98112 66778',
        line1: 'B-44 Greater Kailash Part 1',
        city: 'New Delhi',
        state: 'Delhi',
        postalCode: '110048',
      },
      subtotal: 17900,
      discountAmount: 1790,
      couponCode: 'HERITAGE10',
      shippingCharge: 0,
      taxAmount: 806,
      totalAmount: 16916,
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      orderStatus: 'Placed',
      estimatedDeliveryDate: new Date(Date.now() + 6 * 86400000),
      statusHistory: [
        { status: 'Placed', note: 'COD order placed', updatedAt: daysAgo(1) },
      ],
      createdAt: daysAgo(1),
    },
    {
      orderNumber: 'KV-261212-M2N3',
      user: radhika._id,
      guestEmail: radhika.email,
      items: [
        {
          product: p[8]._id,
          name: p[8].name,
          slug: p[8].slug,
          sku: p[8].sku,
          image: p[8].images[0].url,
          price: p[8].sellingPrice,
          originalPrice: p[8].originalPrice,
          quantity: 1,
          lineTotal: p[8].sellingPrice,
        },
      ],
      shippingAddress: {
        fullName: 'Radhika Menon',
        phone: '+91 98112 66778',
        line1: 'B-44 Greater Kailash Part 1',
        city: 'New Delhi',
        state: 'Delhi',
        postalCode: '110048',
      },
      subtotal: 4850,
      discountAmount: 0,
      shippingCharge: 199,
      taxAmount: 243,
      totalAmount: 5292,
      paymentMethod: 'COD',
      paymentStatus: 'Not Applicable',
      orderStatus: 'Cancelled',
      cancellationReason: 'Customer changed colour preference prior to dispatch',
      statusHistory: [
        { status: 'Placed', note: 'COD order placed', updatedAt: daysAgo(7) },
        { status: 'Cancelled', note: 'Cancelled before dispatch and stock restored', updatedBy: admin._id, updatedAt: daysAgo(6) },
      ],
      createdAt: daysAgo(7),
    },
  ]);

  // 9. One Pending Return Request for Admin Demo
  await ReturnRequest.create({
    order: seededOrders[1]._id,
    user: priya._id,
    type: 'exchange',
    reason: 'Prefer a different colour shade for upcoming ceremony',
    details: 'The weave is gorgeous; would like to exchange for the Emerald Kanjivaram if available. Tags and muslin wrap intact.',
    status: 'Pending',
    refundStatus: 'Pending',
  });

  // 10. Authentic Customer Reviews & Testimonials
  await Review.create([
    {
      product: p[0]._id,
      user: ananya._id,
      rating: 5,
      title: 'True heirloom Banarasi drape',
      comment:
        'Wore the Sindoori Katan silk saree for my sister’s wedding pheras. The antique zari catches warm lighting without looking garish, and the silk drapes effortlessly.',
      isVerifiedPurchase: true,
      isApproved: true,
    },
    {
      product: p[0]._id,
      user: kavita._id,
      rating: 5,
      title: 'Exquisite packaging and genuine weave',
      comment:
        'Arrived wrapped in breathable cotton muslin inside a sturdy keepsake box. The colour is even richer in person than in photographs.',
      isVerifiedPurchase: true,
      isApproved: true,
    },
    {
      product: p[1]._id,
      user: priya._id,
      rating: 5,
      title: 'Classic Kanchipuram craftsmanship',
      comment:
        'The contrast burgundy temple border against turmeric gold is stunning. Cash on Delivery made ordering a high-value silk saree completely stress-free.',
      isVerifiedPurchase: true,
      isApproved: true,
    },
    {
      product: p[2]._id,
      user: kavita._id,
      rating: 5,
      title: 'Magnificent emerald lustre',
      comment:
        'Every peacock motif is woven cleanly with zero loose threads on the reverse. Worth every rupee.',
      isVerifiedPurchase: true,
      isApproved: true,
    },
    {
      product: p[3]._id,
      user: radhika._id,
      rating: 5,
      title: 'Graceful and featherlight Tussar',
      comment:
        'The warm ivory shade and olive-gold blouse contrast earned compliments all evening. Ideal for daytime receptions.',
      isVerifiedPurchase: false,
      isApproved: true,
    },
    {
      product: p[4]._id,
      user: ananya._id,
      rating: 5,
      title: 'My favourite summer handloom',
      comment:
        'Soft, breathable Chanderi cotton silk with a very dignified zari border. Looks polished from morning meetings to evening dinners.',
      isVerifiedPurchase: true,
      isApproved: true,
    },
  ]);

  // 11. Contact Inquiry & Audit Logs
  await ContactInquiry.create({
    name: 'Shruti Kulkarni',
    email: 'shruti.k@example.com',
    phone: '+91 98220 99811',
    subject: 'Bridal Trousseau Consultation (6 Sarees)',
    message:
      'Hello KalaVastra team, I am curating a bridal trousseau for my daughter’s wedding in February. Could we schedule a WhatsApp video viewing for Banarasi and Kanjivaram drapes?',
    status: 'New',
  });

  await StockHistory.insertMany(
    publishedProducts.slice(0, 6).map((prod) => ({
      product: prod._id,
      previousStock: prod.stock + 2,
      change: -2,
      newStock: prod.stock,
      reason: 'order_placed',
      note: 'Historical COD sales stock deduction',
      performedBy: admin._id,
    }))
  );

  await ActivityLog.create([
    {
      actor: uploader._id,
      actorName: uploader.name,
      actorRole: 'uploader',
      action: 'product_submitted',
      entityType: 'Product',
      entityId: uploaderSubmissions[0]._id,
      summary: `Submitted "${uploaderSubmissions[0].name}" (${uploaderSubmissions[0].sku}) for Admin approval`,
    },
    {
      actor: uploader._id,
      actorName: uploader.name,
      actorRole: 'uploader',
      action: 'product_submitted',
      entityType: 'Product',
      entityId: uploaderSubmissions[1]._id,
      summary: `Submitted "${uploaderSubmissions[1].name}" (${uploaderSubmissions[1].sku}) for Admin approval`,
    },
    {
      actor: admin._id,
      actorName: admin.name,
      actorRole: 'admin',
      action: 'product_rejected',
      entityType: 'Product',
      entityId: uploaderSubmissions[2]._id,
      summary: `Rejected "${uploaderSubmissions[2].name}" (${uploaderSubmissions[2].sku}): requested close-up pallu photo`,
    },
    {
      actor: admin._id,
      actorName: admin.name,
      actorRole: 'admin',
      action: 'order_updated',
      entityType: 'Order',
      entityId: seededOrders[2]._id,
      summary: `Dispatched COD order ${seededOrders[2].orderNumber} via Blue Dart Express`,
    },
  ]);

  await Notification.create([
    {
      user: admin._id,
      title: '2 Saree Submissions Pending Approval',
      message: 'Karan Dev Sharma submitted 2 new saree listings awaiting your review.',
      type: 'product',
      link: '/admin/approvals',
    },
    {
      user: uploader._id,
      title: 'Revision Requested: Shahi Gulab Saree',
      message: 'Admin requested a close-up pallu image and blouse length clarification.',
      type: 'product',
      link: `/uploader/products/${uploaderSubmissions[2]._id}/edit`,
    },
  ]);

  console.log('Seed complete!');
  console.log('Demo Accounts:');
  console.log('  Admin:    admin@kalavastra.in / Admin@123');
  console.log('  Uploader: uploader@kalavastra.in / Uploader@123');
  console.log('  Customer: ananya@example.com / Customer@123');
  if (!alreadyConnected) {
    await mongoose.disconnect();
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  seedDatabase({ alreadyConnected: false }).catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  });
}
