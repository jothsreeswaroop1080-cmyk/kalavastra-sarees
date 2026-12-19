import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { ProductCard } from '../../components/customer/ProductCard.jsx';
import { SeoHead } from '../../components/common/SeoHead.jsx';

export function WishlistPage() {
  const { isAuthenticated } = useAuth();
  const { wishlist } = useCart();

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 72 }}>
      <SeoHead title="My Wishlist" canonicalPath="/wishlist" />
      <h1 style={{ fontSize: 36, marginBottom: 24 }}>Saved Sarees (Wishlist)</h1>

      {!isAuthenticated ? (
        <div className="surface-card" style={{ textAlign: 'center', padding: 56 }}>
          <Heart size={34} color="var(--maroon-800)" style={{ margin: '0 auto 12px' }} />
          <h2>Sign In to Access Your Wishlist</h2>
          <p style={{ color: 'var(--ink-500)', marginBottom: 20 }}>
            Save your favourite Banarasi, Kanjivaram, and Chanderi drapes across devices.
          </p>
          <Link to="/login" className="btn btn-primary">Sign In</Link>
        </div>
      ) : wishlist.length === 0 ? (
        <div className="surface-card" style={{ textAlign: 'center', padding: 56 }}>
          <h2>Your Wishlist Is Empty</h2>
          <p style={{ color: 'var(--ink-500)', marginBottom: 20 }}>
            Tap the heart icon on any saree to curate your personal trousseau list.
          </p>
          <Link to="/shop" className="btn btn-primary">Explore Sarees</Link>
        </div>
      ) : (
        <div className="product-grid">
          {wishlist.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
