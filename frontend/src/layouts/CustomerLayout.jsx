import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  MessageCircle,
  LogOut,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import { buildWhatsAppLink } from '../utils/format.js';

export function CustomerLayout() {
  const { user, logout } = useAuth();
  const { cart, wishlist } = useCart();
  const { settings, categories } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmittingNews(true);
    try {
      const { data } = await api.post('/storefront/newsletter', { email: newsletterEmail });
      showToast(data.message, 'success');
      setNewsletterEmail('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingNews(false);
    }
  };

  const waSupportUrl = buildWhatsAppLink(
    settings.whatsappNumber,
    `Namaste ${settings.storeName}! I would like assistance choosing a saree.`
  );

  return (
    <div className="storefront-root">
      <div className="announcement-bar no-print">{settings.announcementText}</div>

      <header className="site-header no-print">
        <div className="container header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            <Link to="/" className="brand-mark">
              <span className="brand-mark__name">{settings.storeName}</span>
              <span className="brand-mark__sub">Heritage Handloom House</span>
            </Link>
          </div>

          <nav className="primary-nav" aria-label="Main saree categories">
            <NavLink to="/shop" end>All Sarees</NavLink>
            {categories.slice(0, 5).map((cat) => (
              <NavLink key={cat._id} to={`/category/${cat.slug}`}>
                {cat.name.replace(' Sarees', '')}
              </NavLink>
            ))}
            <NavLink to="/track-order">Track Order</NavLink>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search sarees"
            >
              <Search size={19} />
            </button>

            <Link to="/wishlist" className="icon-btn" aria-label="Wishlist">
              <Heart size={19} />
              {wishlist.length > 0 && <span className="badge-count">{wishlist.length}</span>}
            </Link>

            <Link to="/cart" className="icon-btn" aria-label="Shopping Bag">
              <ShoppingBag size={19} />
              {cart.itemCount > 0 && <span className="badge-count">{cart.itemCount}</span>}
            </Link>

            {user ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {user.role === 'admin' && (
                  <Link to="/admin" className="btn btn-outline btn-sm" title="Admin Dashboard">
                    <ShieldCheck size={14} /> Admin
                  </Link>
                )}
                {user.role === 'uploader' && (
                  <Link to="/uploader" className="btn btn-outline btn-sm" title="Uploader Portal">
                    <UploadCloud size={14} /> Uploader
                  </Link>
                )}
                {user.role === 'customer' && (
                  <Link to="/account" className="icon-btn" title="My Account">
                    <User size={19} />
                  </Link>
                )}
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => {
                    logout();
                    showToast('Signed out successfully.');
                    navigate('/');
                  }}
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut size={17} />
                </button>
              </div>
            ) : (
              <Link to="/login" className="btn btn-secondary btn-sm">
                Sign In
              </Link>
            )}
          </div>
        </div>

        {searchOpen && (
          <div className="header-search-bar">
            <div className="container">
              <form onSubmit={handleSearch} className="header-search-form">
                <input
                  type="search"
                  className="form-input"
                  placeholder="Search Banarasi, Kanjivaram, Tussar silk, emerald, bridal..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                />
                <button type="submit" className="btn btn-primary">
                  Search
                </button>
              </form>
            </div>
          </div>
        )}

        {mobileMenuOpen && (
          <div
            style={{
              background: 'var(--bg-surface)',
              borderTop: '1px solid var(--border-subtle)',
              padding: '16px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <Link to="/shop" onClick={() => setMobileMenuOpen(false)}>All Sarees</Link>
            {categories.map((cat) => (
              <Link key={cat._id} to={`/category/${cat.slug}`} onClick={() => setMobileMenuOpen(false)}>
                {cat.name}
              </Link>
            ))}
            <Link to="/track-order" onClick={() => setMobileMenuOpen(false)}>Track Order</Link>
            <Link to="/about" onClick={() => setMobileMenuOpen(false)}>About KalaVastra</Link>
            <Link to="/contact" onClick={() => setMobileMenuOpen(false)}>Contact Concierge</Link>
            <Link to="/admin/login" onClick={() => setMobileMenuOpen(false)}>Admin Portal</Link>
            <Link to="/uploader/login" onClick={() => setMobileMenuOpen(false)}>Product Uploader Portal</Link>
          </div>
        )}
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="site-footer no-print">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: 28,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: '#fff',
                  marginBottom: 8,
                }}
              >
                {settings.storeName}
              </div>
              <p style={{ fontSize: 13, lineHeight: 1.7, margin: '0 0 16px', color: '#c4b8ab' }}>
                Celebrating India’s living handloom traditions—curating authentic Banarasi, Kanjivaram,
                Tussar Silk, and Chanderi drapes woven directly with master artisan families.
              </p>
              <div style={{ fontSize: 13, color: '#d8cec2' }}>
                <div>{settings.storeAddress}</div>
                <div style={{ marginTop: 6 }}>
                  {settings.supportPhone} · {settings.supportEmail}
                </div>
              </div>
            </div>

            <div>
              <h3 className="footer-heading">Collections</h3>
              <ul className="footer-links">
                <li><Link to="/shop">All Heritage Sarees</Link></li>
                {categories.map((c) => (
                  <li key={c._id}>
                    <Link to={`/category/${c.slug}`}>{c.name}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="footer-heading">Client Care & Policies</h3>
              <ul className="footer-links">
                <li><Link to="/about">Our Heritage Story</Link></li>
                <li><Link to="/contact">Contact Us</Link></li>
                <li><Link to="/track-order">Track Your Order</Link></li>
                <li><Link to="/faq">FAQs & Saree Care</Link></li>
                <li><Link to="/shipping-policy">Shipping & Delivery Policy</Link></li>
                <li><Link to="/return-policy">Return & Refund Policy</Link></li>
                <li><Link to="/cancellation-policy">Cancellation Policy</Link></li>
                <li><Link to="/privacy-policy">Privacy Policy</Link></li>
                <li><Link to="/terms">Terms & Conditions</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="footer-heading">The Loom Journal</h3>
              <p style={{ fontSize: 13, color: '#c4b8ab', margin: '0 0 14px' }}>
                Receive private previews of seasonal Banarasi and Kanjivaram weaves, festive offers, and care guides.
              </p>
              <form onSubmit={handleNewsletter} style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
                <input
                  type="email"
                  required
                  placeholder="Enter your email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '9px 12px',
                    background: '#2b2320',
                    border: '1px solid #443833',
                    color: '#fff',
                    fontSize: 13,
                  }}
                />
                <button type="submit" className="btn btn-gold btn-sm" disabled={submittingNews}>
                  Join
                </button>
              </form>

              <div style={{ fontSize: 12, color: '#a99d91', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 14 }}>
                <div style={{ marginBottom: 6, color: 'var(--gold-400)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                  Staff Portals
                </div>
                <div style={{ display: 'flex', gap: 16 }}>
                  <Link to="/admin/login" style={{ textDecoration: 'underline' }}>Admin Login</Link>
                  <Link to="/uploader/login" style={{ textDecoration: 'underline' }}>Product Uploader Login</Link>
                </div>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} {settings.storeName} Heritage Looms. All rights reserved.</span>
            <span>Cash on Delivery Across India · Free Click-to-Chat WhatsApp Support</span>
          </div>
        </div>
      </footer>

      <a
        href={waSupportUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="whatsapp-fab no-print"
        aria-label="Chat with KalaVastra on WhatsApp"
      >
        <MessageCircle size={18} />
        <span>WhatsApp Concierge</span>
      </a>
    </div>
  );
}
