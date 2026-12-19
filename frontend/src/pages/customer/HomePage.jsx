import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star, Truck, ShieldCheck, Sparkles, Banknote } from 'lucide-react';
import { api, getMediaUrl } from '../../services/api.js';
import { ProductCard } from '../../components/customer/ProductCard.jsx';
import { SeoHead } from '../../components/common/SeoHead.jsx';

export function HomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    let mounted = true;
    api
      .get('/storefront/home')
      .then((res) => {
        if (mounted) setData(res.data);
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
  }, []);

  const heroBanners = data?.heroBanners || [];
  const currentHero = heroBanners[activeSlide] || heroBanners[0];

  useEffect(() => {
    if (heroBanners.length <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroBanners.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [heroBanners.length]);

  if (loading) {
    return (
      <div className="container" style={{ padding: '96px 24px', textAlign: 'center', color: 'var(--ink-500)' }}>
        Curating the KalaVastra collections...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container" style={{ padding: '80px 24px', textAlign: 'center' }}>
        <h2>Unable to load storefront</h2>
        <p style={{ color: 'var(--ink-500)' }}>{error || 'Please refresh the page.'}</p>
      </div>
    );
  }

  const promoBanner = data.promoBanners?.[0];

  return (
    <>
      <SeoHead
        title="Handcrafted Indian Heritage Sarees"
        description="Shop authentic handloom Banarasi, Kanjivaram, Tussar Silk, Chanderi Cotton, Designer, and Traditional sarees with Cash on Delivery across India."
        canonicalPath="/"
      />

      {/* Editorial Hero */}
      {currentHero && (
        <section className="hero-section">
          <img
            src={getMediaUrl(currentHero.image)}
            alt={currentHero.title}
            className="hero-bg"
          />
          <div className="hero-overlay" />
          <div className="container">
            <div className="hero-content">
              {currentHero.eyebrow && <span className="eyebrow">{currentHero.eyebrow}</span>}
              <h1 className="hero-title">{currentHero.title}</h1>
              <p className="hero-subtitle">{currentHero.subtitle}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <Link to={currentHero.ctaLink || '/shop'} className="btn btn-gold btn-lg">
                  {currentHero.ctaLabel || 'Explore Collection'} <ArrowRight size={16} />
                </Link>
                <Link
                  to="/category/banarasi-sarees"
                  className="btn btn-lg"
                  style={{ borderColor: 'rgba(255,255,255,0.45)', color: '#fff' }}
                >
                  Bridal Edit
                </Link>
              </div>
            </div>
          </div>

          {heroBanners.length > 1 && (
            <div className="hero-controls">
              {heroBanners.map((b, idx) => (
                <button
                  key={b._id}
                  type="button"
                  className={`hero-dot ${idx === activeSlide ? 'active' : ''}`}
                  onClick={() => setActiveSlide(idx)}
                  aria-label={`Slide ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Brand Assurances */}
      <section className="trust-strip">
        <div className="container">
          <div className="trust-grid">
            <div className="trust-item">
              <Sparkles size={20} color="var(--gold-700)" />
              <div>
                <strong>Authentic Handloom Weaves</strong>
                Sourced directly from Varanasi &amp; Kanchipuram looms
              </div>
            </div>
            <div className="trust-item">
              <Banknote size={20} color="var(--gold-700)" />
              <div>
                <strong>Cash on Delivery Available</strong>
                Pay conveniently at your doorstep across India
              </div>
            </div>
            <div className="trust-item">
              <Truck size={20} color="var(--gold-700)" />
              <div>
                <strong>Complimentary Shipping</strong>
                Free insured delivery on orders above ₹4,999
              </div>
            </div>
            <div className="trust-item">
              <ShieldCheck size={20} color="var(--gold-700)" />
              <div>
                <strong>Muslin Keepsake Packaging</strong>
                Every silk drape arrives ready to treasure
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Saree Category */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Curated Weaves</span>
              <h2 className="section-title">Shop by Heritage Category</h2>
            </div>
            <Link to="/shop" className="section-link">
              View All Sarees <ArrowRight size={14} />
            </Link>
          </div>

          <div className="category-grid">
            {data.categories.map((cat) => (
              <Link key={cat._id} to={`/category/${cat.slug}`} className="category-card">
                <div className="category-card__media">
                  <img src={getMediaUrl(cat.image)} alt={cat.name} loading="lazy" />
                </div>
                <div className="category-card__body">
                  <div className="category-card__name">{cat.name}</div>
                  <div className="category-card__meta">Explore Collection</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      <section className="section section-cream">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Fresh Off the Loom</span>
              <h2 className="section-title">New Arrivals</h2>
            </div>
            <Link to="/shop?sort=newest" className="section-link">
              Browse Newest <ArrowRight size={14} />
            </Link>
          </div>

          <div className="product-grid">
            {data.newArrivals.slice(0, 4).map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Craftsmanship Banner */}
      {promoBanner && (
        <section className="section">
          <div className="container">
            <div className="editorial-banner">
              <div className="editorial-banner__media">
                <img src={getMediaUrl(promoBanner.image)} alt={promoBanner.title} loading="lazy" />
              </div>
              <div className="editorial-banner__body">
                {promoBanner.eyebrow && <span className="eyebrow">{promoBanner.eyebrow}</span>}
                <h2>{promoBanner.title}</h2>
                <p>{promoBanner.subtitle}</p>
                <div>
                  <Link to={promoBanner.ctaLink || '/about'} className="btn btn-gold">
                    {promoBanner.ctaLabel || 'Discover Our Craft'} <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Best-Selling Sarees */}
      <section className="section" style={{ paddingTop: 12 }}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Most Admired Drapes</span>
              <h2 className="section-title">Best-Selling Sarees</h2>
            </div>
            <Link to="/shop?sort=popularity" className="section-link">
              View All Best Sellers <ArrowRight size={14} />
            </Link>
          </div>

          <div className="product-grid">
            {data.bestSellers.slice(0, 4).map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Featured Festive & Bridal Edit */}
      <section className="section section-cream">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Trousseau &amp; Occasion</span>
              <h2 className="section-title">Featured Collections</h2>
            </div>
            <Link to="/shop?featured=true" className="section-link">
              Shop Featured <ArrowRight size={14} />
            </Link>
          </div>

          <div className="product-grid">
            {data.featured.slice(0, 4).map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Promotional Offer Strip */}
      <section style={{ padding: '44px 0', backgroundColor: 'var(--bg-surface)', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
        <div className="container" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 20 }}>
          <div>
            <span className="eyebrow" style={{ color: 'var(--maroon-800)', marginBottom: 4 }}>Seasonal Privilege</span>
            <h2 style={{ fontSize: 30 }}>Use Code <span style={{ color: 'var(--maroon-800)' }}>HERITAGE10</span> for 10% Off Orders Above ₹3,500</h2>
            <p style={{ margin: '6px 0 0', color: 'var(--ink-500)', fontSize: 14 }}>
              Or apply <strong>FESTIVE500</strong> for flat ₹500 off orders above ₹2,500 · Cash on Delivery eligible
            </p>
          </div>
          <Link to="/shop" className="btn btn-primary">
            Shop With Privilege
          </Link>
        </div>
      </section>

      {/* Customer Testimonials */}
      {data.testimonials?.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-header">
              <div>
                <span className="eyebrow">Patron Stories</span>
                <h2 className="section-title">Words from Our Patrons</h2>
              </div>
            </div>

            <div className="testimonial-grid">
              {data.testimonials.slice(0, 3).map((review) => (
                <div key={review._id} className="testimonial-card">
                  <div className="stars">
                    {Array.from({ length: review.rating }).map((_, i) => (
                      <Star key={i} size={14} fill="currentColor" />
                    ))}
                  </div>
                  {review.title && (
                    <h3 style={{ fontSize: 20 }}>{review.title}</h3>
                  )}
                  <p style={{ margin: 0, color: 'var(--ink-700)', fontSize: 14 }}>
                    “{review.comment}”
                  </p>
                  <div style={{ marginTop: 'auto', paddingTop: 10, borderTop: '1px solid var(--border-subtle)', fontSize: 12, color: 'var(--ink-500)' }}>
                    <strong style={{ color: 'var(--ink-900)' }}>{review.user?.name || 'Verified Patron'}</strong>
                    {review.product && (
                      <span>
                        {' '}·{' '}
                        <Link to={`/product/${review.product.slug}`} style={{ textDecoration: 'underline' }}>
                          {review.product.name}
                        </Link>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
