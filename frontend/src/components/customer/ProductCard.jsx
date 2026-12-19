import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import { getMediaUrl } from '../../services/api.js';
import { formatINR } from '../../utils/format.js';
import { useCart } from '../../context/CartContext.jsx';

export function ProductCard({ product }) {
  const { addItem, toggleWishlist, isInWishlist } = useCart();
  const primaryImage = product.images?.find((i) => i.isPrimary) || product.images?.[0];
  const wished = isInWishlist(product._id);
  const outOfStock = product.stock <= 0;

  return (
    <article className="product-card">
      <div className="product-card__media">
        <Link to={`/product/${product.slug}`}>
          <img
            src={getMediaUrl(primaryImage?.url)}
            alt={primaryImage?.alt || product.name}
            loading="lazy"
          />
        </Link>

        <div className="product-card__badges">
          {product.discountPercent > 0 && (
            <span className="tag-discount">{product.discountPercent}% OFF</span>
          )}
          {outOfStock && <span className="tag-stock-out">Sold Out</span>}
        </div>

        <button
          type="button"
          className={`product-card__wish ${wished ? 'active' : ''}`}
          onClick={() => toggleWishlist(product._id)}
          aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart size={16} fill={wished ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="product-card__body">
        <div className="product-card__meta">
          {product.category?.name || 'Heritage Saree'}
        </div>
        <Link to={`/product/${product.slug}`} className="product-card__title">
          {product.name}
        </Link>
        <div className="product-card__attrs">
          {product.fabric} · {product.color}
        </div>

        <div className="price-row">
          <span className="price-current">{formatINR(product.sellingPrice)}</span>
          {product.originalPrice > product.sellingPrice && (
            <span className="price-original">{formatINR(product.originalPrice)}</span>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          style={{ width: '100%' }}
          disabled={outOfStock}
          onClick={() => addItem(product._id, 1)}
        >
          <ShoppingBag size={14} />
          {outOfStock ? 'Out of Stock' : 'Add to Bag'}
        </button>
      </div>
    </article>
  );
}
