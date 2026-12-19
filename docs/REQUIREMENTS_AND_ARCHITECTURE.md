# KalaVastra — Premium Saree E-Commerce Platform
## Phase 1: Project Proposal Requirement Checklist, Architecture & Database Design

Source of Truth: *Premium Saree E-commerce Website – Project Proposal & Functional Scope (Design Dynasty)*, refined for the Free-Tier Client Demonstration (Cash on Delivery only; free WhatsApp `wa.me` click-to-chat).

---

## 1. Requirement Tracking Checklist

### A. Customer-Facing Website (Proposal §4)
- [x] **Homepage (§4.1)**: Announcement bar, responsive brand header, search, wishlist & cart icons, editorial hero slider/banners, new arrivals, featured & trending collections, best-selling sarees, category showcase, seasonal/discount promotional banners, customer testimonials, Instagram/social links, newsletter subscription, WhatsApp floating support button, full footer.
- [x] **Product Catalogue & Discovery (§4.2)**: Product cards (image, title, original & selling price, discount %, fabric/color, stock indicator, quick wishlist & cart actions), categories (Silk, Cotton, Banarasi, Kanjivaram, Designer, Traditional), keyword search, filters (price range, color, fabric, occasion, availability, category), sorting (price asc/desc, newest, popularity, rating), pagination.
- [x] **Product Details (§4.3)**: Multi-image gallery with interactive hover/click zoom, name, SKU, description, original/selling price & discount, fabric, color, design, occasion, saree length, blouse-piece details, care instructions, stock status, quantity selector, Add to Cart & Wishlist controls, ratings & customer reviews, estimated delivery info, WhatsApp & social share/enquiry, related products & recently viewed products.
- [x] **Informational & Policy Pages (§4.4)**: About Us, Contact Us (with inquiry form persisted to DB), FAQ, Privacy Policy, Terms & Conditions, Shipping & Delivery Policy, Return & Refund Policy, Cancellation Policy (with saree care guidance).

### B. Customer Account & Shopping Journey (Proposal §5)
- [x] Registration, Login, Logout with JWT & bcrypt password hashing.
- [x] Forgot / Reset Password workflow (free-tier local/demo reset token flow; SMTP optional via env vars, documented).
- [x] Profile management & multiple saved shipping addresses (default address support).
- [x] Order history, order details, delivery status timeline, and public/authenticated Order Tracking page.
- [x] Wishlist management & persistent Shopping Cart (synced with MongoDB for authenticated users, localStorage guest cart merged on login).
- [x] Guest checkout support + registered customer checkout.
- [x] Cancellation request submission (subject to eligible statuses) and Return/Exchange request submission with reason selection.
- [x] Customer review & rating submission (verified/authenticated customers).

### C. Cart, Checkout & Cash on Delivery (Proposal §5.1, §6 — Modified per Master Prompt §4)
- [x] Server-side inventory validation, price recalculation, discount/coupon rule validation, shipping fee & free-shipping threshold calculation, tax calculation.
- [x] **Cash on Delivery (COD) ONLY**: All online payment gateways (Razorpay, Stripe, PayPal, UPI) are strictly excluded for the demo.
- [x] Initial `paymentStatus: 'Pending'`, `paymentMethod: 'COD'`; only authorized Admins may mark COD payment as `Collected`.
- [x] Duplicate order prevention using client idempotency key (`idempotencyKey`) + atomic inventory deduction (`$gte` stock check) to prevent overselling or double stock deductions.

### D. WhatsApp Support (Proposal §7 — Free-Tier Alternative per Master Prompt §13)
- [x] Official `https://wa.me/<number>?text=<encoded>` click-to-chat integration.
- [x] Floating WhatsApp support button, product-specific enquiry button, and order-specific enquiry link with pre-filled messages.
- [x] Configurable store WhatsApp number from Admin Store Settings.
- [x] *Documented Limitation*: Paid WhatsApp Business Cloud API automated transactional push messages & abandoned-cart broadcasts are excluded under the strict free-tier policy; click-to-chat enquiry links and Admin notification templates/logs are provided instead.

### E. Admin Login & Dashboard (Proposal §8)
- [x] **Overview (§8.1)**: Live DB stats (total orders, revenue/sales summary, pending/completed/cancelled orders, total customers, total products, low-stock alerts, recent orders) + interactive sales & order status charts with date-range filter (7d / 30d / 90d / All).
- [x] **Product & Category Management (§8.2)**: Full CRUD, archive/unarchive, publish/unpublish, featured/trending flags, multi-image uploads, categories & subcategories, prices, discounts, SKUs, stock quantities.
- [x] **Approval Queue (§8.2, §10)**: Review uploader-submitted products, inspect details & images, approve (eligible/published) or reject with feedback comments, recorded in `ActivityLog`.
- [x] **Inventory Management (§8.3)**: Inline stock adjustments, low-stock alerts, out-of-stock indicators, `StockHistory` audit trail, atomic overselling prevention.
- [x] **Order Management (§8.4)**: Search/filter by order number, customer, date, status; view details; update status; mark COD payment collected; enter courier name, tracking number, estimated delivery; manage cancellations & return/refund requests; printable/downloadable HTML/PDF-ready invoice; CSV export.
- [x] **Customer Management (§8.5)**: Search/view customer profiles & order histories, disable/reactivate accounts, view & resolve contact support enquiries.
- [x] **Promotions, Content & Reports (§8.6)**: Coupon CRUD (percentage/fixed, validity dates, min order, usage limits), homepage banner CRUD, review moderation, store settings (contact info, WhatsApp number, shipping charges, free-shipping threshold, tax rate), daily/weekly/monthly sales summaries, best-sellers, inventory & customer reports with CSV export.

### F. Product Uploader Login & Approval Workflow (Proposal §9 & §10)
- [x] Dedicated Uploader portal with separate layout, secure login, and visible permission scope.
- [x] Summary metrics: total uploaded, drafts, pending approval, approved, rejected, plus recent activity log.
- [x] Create/edit saree products with multi-image upload, full saree specifications, save as `draft` or submit as `pending_approval`.
- [x] View Admin rejection feedback, edit rejected products, and resubmit for approval.
- [x] Strict backend RBAC: Uploaders cannot access admin settings, customers, orders, coupons, or publish products directly without approval (and can only manage their own submissions).

### G. Technical SEO, Security & Free-Tier Architecture (Proposal §12, §13, §14)
- [x] SEO-friendly slugs, per-page dynamic `<title>`, meta descriptions, canonical URLs, Open Graph tags, JSON-LD `Product` & `BreadcrumbList` structured data, `robots.txt`, dynamic `/api/seo/sitemap.xml` (and static fallback), alt text, lazy-loaded images.
- [x] Security: bcrypt (12 rounds), JWT auth with role middleware, `helmet`, `express-rate-limit` on auth/checkout endpoints, input validation (`express-validator`), strict Multer MIME/size validation, NoSQL injection sanitization, CORS whitelist, centralized safe error handler.

---

## 2. Architecture Overview

- **Frontend (`frontend/`)**: React 18 + Vite + JavaScript + React Router v6 + Axios + Context API (`AuthContext`, `CartContext`, `WishlistContext`, `StoreContext`, `ToastContext`) + Modular Vanilla CSS Design System (Warm Ivory `#FAF6F0`, Deep Maroon `#6B1D2F`, Muted Antique Gold `#B89146`, Charcoal `#231F20`, Cormorant Garamond editorial serif + Plus Jakarta Sans UI sans-serif).
- **Backend (`backend/`)**: Node.js + Express.js + Mongoose ODM + Multer local upload storage (with optional Cloudinary free-tier adapter via env vars) + modular `routes -> validators -> controllers -> services -> models`.
- **Database**: MongoDB 7 (local Docker/Community Edition for zero-cost local run; drop-in compatible with MongoDB Atlas M0 Free Tier via `MONGO_URI`).

---

## 3. MongoDB Schema Design (14 Collections)

1. `User`: name, email (unique), phone, passwordHash, role (`customer` | `admin` | `uploader`), isActive, permissions (`canSetStock`, `canPublishDirectly`), resetPasswordToken, resetPasswordExpires, lastLoginAt.
2. `Category`: name, slug (unique), description, image, subcategories (`[{ name, slug }]`), displayOrder, isActive.
3. `Product`: name, slug (unique), sku (unique), description, shortDescription, images (`[{ url, alt, isPrimary }]`), category (ref Category), subcategory, originalPrice, sellingPrice, discountPercent, fabric, color, design, occasion, sareeLength, blousePiece, careInstructions, stock, lowStockThreshold, isFeatured, isTrending, isNewArrival, isBestSeller, approvalStatus (`draft` | `pending_approval` | `approved` | `rejected`), isPublished, isArchived, rejectionReason, reviewedBy (ref User), reviewedAt, submittedBy (ref User), ratingAverage, ratingCount, soldCount, seo (`{ metaTitle, metaDescription }`).
4. `Cart`: user (ref User, unique), items (`[{ product, quantity }]`), couponCode.
5. `Wishlist`: user (ref User, unique), products (`[ref Product]`).
6. `Address`: user (ref User), fullName, phone, line1, line2, landmark, city, state, postalCode, country, addressType (`home` | `work` | `other`), isDefault.
7. `Order`: orderNumber (unique), idempotencyKey (unique sparse), user (ref User, optional for guest), guestEmail, items (`[{ product, name, sku, image, price, originalPrice, quantity, lineTotal }]`), shippingAddress, subtotal, discountAmount, couponCode, shippingCharge, taxAmount, totalAmount, paymentMethod (`COD`), paymentStatus (`Pending` | `Collected` | `Refunded` | `Not Applicable`), orderStatus (`Placed` | `Confirmed` | `Processing` | `Shipped` | `Out for Delivery` | `Delivered` | `Cancellation Requested` | `Cancelled` | `Return Requested` | `Returned`), courierName, trackingNumber, estimatedDeliveryDate, notes, cancellationReason, statusHistory (`[{ status, note, updatedBy, updatedAt }]`), codCollectedAt, codCollectedBy.
8. `Coupon`: code (unique uppercase), description, discountType (`percentage` | `fixed`), discountValue, minOrderAmount, maxDiscountAmount, validFrom, validUntil, usageLimit, usedCount, isActive.
9. `Review`: product (ref Product), user (ref User), rating (1-5), title, comment, isVerifiedPurchase, isApproved.
10. `ReturnRequest`: order (ref Order), user (ref User), type (`return` | `exchange` | `cancellation`), reason, details, items, status (`Pending` | `Approved` | `Rejected` | `Completed`), refundStatus (`Not Required` | `Pending` | `Processed`), adminNote, processedBy (ref User).
11. `StockHistory`: product (ref Product), previousStock, change, newStock, reason (`initial` | `manual_adjustment` | `order_placed` | `order_cancelled` | `return_restocked` | `uploader_submission`), referenceId, note, performedBy (ref User).
12. `Notification`: user (ref User), title, message, type, link, isRead.
13. `ActivityLog`: actor (ref User), actorRole, action, entityType, entityId, summary, metadata.
14. `Banner`, `StoreSettings`, `ContactInquiry`, `NewsletterSubscriber`: CMS & storefront management models required by Proposal §4.1, §4.4, §8.5, §8.6.

---

## 4. Free-Tier Services & Documented Limitations

| Layer | Local Development (Free) | Cloud Free-Tier Option | Known Free-Tier Limitations |
|---|---|---|---|
| Database | MongoDB 7 Community (Docker) | MongoDB Atlas M0 | 512 MB storage, shared RAM, max 500 connections |
| Backend Hosting | `localhost:5000` | Render Web Service Free | Spins down after 15 min inactivity (cold start ~30-50s), ephemeral local disk |
| Frontend Hosting | `localhost:5173` (Vite) | Vercel Hobby Free | Non-commercial hobby terms; bandwidth & build minute limits |
| Image Storage | Local `/uploads/products` + `/images/sarees` | Cloudinary Free Tier (optional env) | 25 monthly credits; local disk is ephemeral on Render free tier |
| WhatsApp | Official `wa.me` click-to-chat | Official `wa.me` click-to-chat | Manual customer-initiated chat; no automated Cloud API broadcasts |
| Password Reset | Dev/demo reset token link (no paid SMTP needed) | Optional free SMTP (e.g. Brevo/Gmail App Password) | Free SMTP providers cap daily sends |
