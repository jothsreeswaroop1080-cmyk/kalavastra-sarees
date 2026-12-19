import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Heart,
  ShoppingBag,
  MessageCircle,
  Share2,
  Star,
  Truck,
  CheckCircle2,
  ZoomIn,
} from 'lucide-react';
import { api, getMediaUrl } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { ProductCard } from '../../components/customer/ProductCard.jsx';
import { SeoHead } from '../../components/common/SeoHead.jsx';
import { buildWhatsAppLink, formatDate, formatINR } from '../../utils/format.js';

const RECENT_KEY = 'kv_recently_viewed';

export function ProductDetailPage() {
  const { slug } = useParams();
  const { isAuthenticated } = useAuth();
  const { addItem, toggleWishlist, isInWishlist } = useCart();
  const { settings } = useStore();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [related, setRelated] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState('50% 50%');
  const [quantity, setQuantity] = useState(1);

  // Review form state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    setActiveImageIdx(0);
    setQuantity(1);
    setZoomed(false);

    api
      .get(`/storefront/products/${slug}`)
      .then((res) => {
        if (!mounted) return;
        const prod = res.data.product;
        setProduct(prod);
        setReviews(res.data.reviews || []);
        setRelated(res.data.relatedProducts || []);

        // Track recently viewed in localStorage
        try {
          const prev = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
          const filtered = prev.filter((item) => item._id !== prod._id);
          setRecentlyViewed(filtered.slice(0, 4));
          const updated = [
            {
              _id: prod._id,
              slug: prod.slug,
              name: prod.name,
              sellingPrice: prod.sellingPrice,
              originalPrice: prod.originalPrice,
              discountPercent: prod.discountPercent,
              fabric: prod.fabric,
              color: prod.color,
              stock: prod.stock,
              category: prod.category,
              images: prod.images,
            },
            ...filtered,
          ].slice(0, 6);
          localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage errors
        }
      })
      .catch((err) => {
        if (mounted) setError(err.message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  const jsonLd = useMemo(() => {
    if (!product) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      sku: product.sku,
      description: product.shortDescription || product.description,
      image: product.images?.map((i) => `${window.location.origin}${getMediaUrl(i.url)}`),
      brand: { '@type': 'Brand', name: settings.storeName },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: product.sellingPrice,
        availability:
          product.stock > 0
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
      },
    };
  }, [product, settings.storeName]);

  const handleMouseMove = (e) => {
    if (!zoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin(`${x}% ${y}%`);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    try {
      const { data } = await api.post(`/storefront/products/${product._id}/reviews`, {
        rating,
        title: reviewTitle,
        comment: reviewComment,
      });
      showToast(data.message, 'success');
      setReviewTitle('');
      setReviewComment('');
      setReviews((prev) => {
        const withoutOld = prev.filter((r) => r._id !== data.review._id);
        return [data.review, ...withoutOld];
      });
      setProduct((prev) => ({
        ...prev,
        ratingAverage: data.ratingAverage,
        ratingCount: data.ratingCount,
      }));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleCopyShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    showToast('Product link copied to clipboard.', 'success');
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '80px 24px', textAlign: 'center', color: 'var(--ink-500)' }}>
        Loading saree details...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container" style={{ padding: '80px 24px', textAlign: 'center' }}>
        <h2>Saree Not Found</h2>
        <p style={{ color: 'var(--ink-500)', marginBottom: 20 }}>{error}</p>
        <Link to="/shop" className="btn btn-primary">Return to Collections</Link>
      </div>
    );
  }

  const images = product.images?.length
    ? product.images
    : [{ url: '/images/sarees/banarasi-crimson.jpg', alt: product.name }];
  const currentImg = images[activeImageIdx] || images[0];
  const wished = isInWishlist(product._id);
  const waEnquiryUrl = buildWhatsAppLink(
    settings.whatsappNumber,
    `Namaste ${settings.storeName}! I am interested in "${product.name}" (SKU: ${product.sku}, Price: ${formatINR(product.sellingPrice)}). Could you share availability & drape details?`
  );

  return (
    <div className="container" style={{ paddingBottom: 72 }}>
      <SeoHead
        title={product.seo?.metaTitle || product.name}
        description={product.seo?.metaDescription || product.shortDescription || product.description.slice(0, 155)}
        canonicalPath={`/product/${product.slug}`}
        ogImage={getMediaUrl(images[0].url)}
        jsonLd={jsonLd}
      />

      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/shop">Collections</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link to={`/category/${product.category.slug}`}>{product.category.name}</Link>
          </>
        )}
        <span>/</span>
        <span>{product.name}</span>
      </nav>

      <div className="pdp-grid">
        {/* Image Gallery with Click-to-Zoom */}
        <div>
          <div
            className={`pdp-main-image ${zoomed ? 'zoomed' : ''}`}
            onClick={() => setZoomed((z) => !z)}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setZoomed(false)}
            title="Click to zoom into weave detail"
          >
            <img
              src={getMediaUrl(currentImg.url)}
              alt={currentImg.alt || product.name}
              style={{ transformOrigin: zoomOrigin }}
            />
            <span
              style={{
                position: 'absolute',
                bottom: 12,
                right: 12,
                background: 'rgba(34,29,26,0.72)',
                color: '#fff',
                padding: '5px 10px',
                fontSize: 11,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <ZoomIn size={13} /> {zoomed ? 'Click to reset' : 'Click to inspect weave'}
            </span>
          </div>

          {images.length > 1 && (
            <div className="pdp-thumbs">
              {images.map((img, idx) => (
                <button
                  key={img._id || idx}
                  type="button"
                  className={`pdp-thumb ${idx === activeImageIdx ? 'active' : ''}`}
                  onClick={() => {
                    setActiveImageIdx(idx);
                    setZoomed(false);
                  }}
                >
                  <img src={getMediaUrl(img.url)} alt={img.alt || `${product.name} thumbnail ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Information & Actions */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <span className="eyebrow" style={{ color: 'var(--gold-700)', marginBottom: 6 }}>
              {product.category?.name} {product.subcategory ? `· ${product.subcategory}` : ''}
            </span>
            <span style={{ fontSize: 12, color: 'var(--ink-500)' }}>SKU: {product.sku}</span>
          </div>

          <h1 style={{ fontSize: 'clamp(28px, 3vw, 38px)', marginBottom: 10 }}>{product.name}</h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div className="stars">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  size={15}
                  fill={i < Math.round(product.ratingAverage || 5) ? 'currentColor' : 'none'}
                />
              ))}
            </div>
            <span style={{ fontSize: 13, color: 'var(--ink-500)' }}>
              {product.ratingCount > 0
                ? `${product.ratingAverage} (${product.ratingCount} patron review${product.ratingCount === 1 ? '' : 's'})`
                : 'New heritage listing'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 16 }}>
            <span style={{ fontSize: 28, fontWeight: 700, color: 'var(--ink-900)' }}>
              {formatINR(product.sellingPrice)}
            </span>
            {product.originalPrice > product.sellingPrice && (
              <>
                <span style={{ fontSize: 16, color: 'var(--ink-400)', textDecoration: 'line-through' }}>
                  {formatINR(product.originalPrice)}
                </span>
                <span className="tag-discount">Save {product.discountPercent}%</span>
              </>
            )}
          </div>
          <p style={{ fontSize: 12, color: 'var(--ink-500)', marginTop: -10, marginBottom: 20 }}>
            Inclusive of GST where applicable · Cash on Delivery available pan-India
          </p>

          <p style={{ color: 'var(--ink-700)', lineHeight: 1.75, marginBottom: 20 }}>
            {product.description}
          </p>

          {/* Availability */}
          <div style={{ marginBottom: 20 }}>
            {product.stock > 0 ? (
              <span className="status-pill pill-success">
                In Stock ({product.stock} piece{product.stock === 1 ? '' : 's'} ready to dispatch)
              </span>
            ) : (
              <span className="status-pill pill-danger">Currently Out of Stock</span>
            )}
          </div>

          {/* Quantity + Add to Bag + Wishlist */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
            <div style={{ display: 'inline-flex', border: '1px solid var(--border-strong)', background: 'var(--bg-surface)' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
              >
                −
              </button>
              <span style={{ padding: '8px 14px', minWidth: 40, textAlign: 'center', fontWeight: 600 }}>
                {quantity}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                disabled={quantity >= product.stock}
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1, minWidth: 180 }}
              disabled={product.stock <= 0}
              onClick={() => addItem(product._id, quantity)}
            >
              <ShoppingBag size={16} />
              {product.stock > 0 ? 'Add to Shopping Bag' : 'Out of Stock'}
            </button>

            <button
              type="button"
              className="btn btn-outline"
              onClick={() => toggleWishlist(product._id)}
              aria-label="Toggle wishlist"
            >
              <Heart size={16} fill={wished ? 'var(--maroon-800)' : 'none'} color={wished ? 'var(--maroon-800)' : 'currentColor'} />
              {wished ? 'Saved' : 'Wishlist'}
            </button>
          </div>

          {/* WhatsApp Product Enquiry & Share */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 24 }}>
            <a
              href={waEnquiryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp btn-sm"
              style={{ flex: 1 }}
            >
              <MessageCircle size={15} /> Enquire About This Saree on WhatsApp
            </a>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleCopyShare}>
              <Share2 size={14} /> Share Link
            </button>
          </div>

          {/* Delivery Info Box */}
          <div style={{ background: 'var(--bg-cream)', border: '1px solid var(--border-subtle)', padding: 14, fontSize: 13, marginBottom: 22 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, marginBottom: 4 }}>
              <Truck size={15} color="var(--maroon-800)" />
              Estimated Delivery: {settings.estimatedDeliveryDaysMin}–{settings.estimatedDeliveryDaysMax} Business Days
            </div>
            <div style={{ color: 'var(--ink-500)' }}>
              Complimentary shipping above {formatINR(settings.freeShippingThreshold)}. Cash on Delivery verified before dispatch.
            </div>
          </div>

          {/* Complete Saree Specification Table */}
          <h2 style={{ fontSize: 22, marginBottom: 4 }}>Saree Specifications &amp; Care</h2>
          <table className="spec-table">
            <tbody>
              <tr><th>Fabric</th><td>{product.fabric}</td></tr>
              <tr><th>Colour</th><td>{product.color}</td></tr>
              {product.design && <tr><th>Weave / Design</th><td>{product.design}</td></tr>}
              <tr><th>Occasion</th><td>{product.occasion}</td></tr>
              <tr><th>Saree Length</th><td>{product.sareeLength}</td></tr>
              <tr><th>Blouse Piece</th><td>{product.blousePiece}</td></tr>
              <tr><th>Care Instructions</th><td>{product.careInstructions}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section style={{ marginTop: 64, paddingTop: 40, borderTop: '1px solid var(--border-subtle)' }}>
        <h2 style={{ fontSize: 30, marginBottom: 24 }}>Patron Reviews ({reviews.length})</h2>
        <div className="portal-two-col" style={{ gridTemplateColumns: '1.3fr 1fr' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {reviews.length === 0 ? (
              <div className="surface-card" style={{ color: 'var(--ink-500)' }}>
                No patron reviews yet. Be the first to share your experience with this saree.
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev._id} className="surface-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div className="stars">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} size={14} fill="currentColor" />
                      ))}
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--ink-500)' }}>{formatDate(rev.createdAt)}</span>
                  </div>
                  {rev.title && <h4 style={{ fontSize: 18, marginBottom: 6 }}>{rev.title}</h4>}
                  <p style={{ margin: '0 0 10px', color: 'var(--ink-700)', fontSize: 14 }}>{rev.comment}</p>
                  <div style={{ fontSize: 12, color: 'var(--ink-500)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong>{rev.user?.name || 'Customer'}</strong>
                    {rev.isVerifiedPurchase && (
                      <span style={{ color: 'var(--success-text)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <CheckCircle2 size={13} /> Verified Patron
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="surface-card">
            <h3 style={{ fontSize: 22, marginBottom: 14 }}>Write a Review</h3>
            {!isAuthenticated ? (
              <p style={{ fontSize: 14, color: 'var(--ink-500)' }}>
                Please <Link to="/login" style={{ color: 'var(--maroon-800)', textDecoration: 'underline' }}>sign in</Link> to submit a verified review.
              </p>
            ) : (
              <form onSubmit={handleReviewSubmit}>
                <div className="form-group">
                  <label className="form-label">Your Rating</label>
                  <select className="form-select" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
                    <option value={5}>5 Stars — Exceptional Heritage Craft</option>
                    <option value={4}>4 Stars — Very Good</option>
                    <option value={3}>3 Stars — Satisfactory</option>
                    <option value={2}>2 Stars — Below Expectations</option>
                    <option value={1}>1 Star — Poor</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Review Headline</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., Rich zari lustre and graceful drape"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Your Review</label>
                  <textarea
                    required
                    minLength={5}
                    className="form-textarea"
                    placeholder="Share impressions of the fabric texture, colour accuracy, and drape..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={submittingReview}>
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Related Sarees */}
      {related.length > 0 && (
        <section style={{ marginTop: 64 }}>
          <h2 style={{ fontSize: 30, marginBottom: 24 }}>Similar Heritage Sarees</h2>
          <div className="product-grid">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section style={{ marginTop: 56 }}>
          <h2 style={{ fontSize: 28, marginBottom: 22 }}>Recently Viewed</h2>
          <div className="product-grid">
            {recentlyViewed.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
