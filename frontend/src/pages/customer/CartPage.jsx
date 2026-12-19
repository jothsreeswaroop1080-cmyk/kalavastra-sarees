import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, ArrowRight, Tag, ShoppingBag } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { getMediaUrl } from '../../services/api.js';
import { formatINR } from '../../utils/format.js';
import { SeoHead } from '../../components/common/SeoHead.jsx';

export function CartPage() {
  const { cart, updateItemQuantity, removeItem, applyCoupon } = useCart();
  const [couponInput, setCouponInput] = useState(cart.couponCode || '');
  const [couponError, setCouponError] = useState('');
  const [applying, setApplying] = useState(false);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponError('');
    setApplying(true);
    try {
      await applyCoupon(couponInput.trim());
    } catch (err) {
      setCouponError(err.message);
    } finally {
      setApplying(false);
    }
  };

  const remainingForFreeShipping = Math.max(
    0,
    (cart.freeShippingThreshold || 4999) - Math.max(0, cart.subtotal - cart.discountAmount)
  );

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 72 }}>
      <SeoHead title="Shopping Bag" canonicalPath="/cart" />
      <h1 style={{ fontSize: 36, marginBottom: 24 }}>Your Shopping Bag</h1>

      {cart.items.length === 0 ? (
        <div className="surface-card" style={{ textAlign: 'center', padding: 64 }}>
          <ShoppingBag size={36} color="var(--gold-700)" style={{ margin: '0 auto 14px' }} />
          <h2 style={{ marginBottom: 8 }}>Your Shopping Bag Is Empty</h2>
          <p style={{ color: 'var(--ink-500)', marginBottom: 24 }}>
            Explore handwoven Banarasi, Kanjivaram, Silk, and Chanderi drapes crafted for timeless occasions.
          </p>
          <Link to="/shop" className="btn btn-primary">
            Explore Saree Collections
          </Link>
        </div>
      ) : (
        <div className="portal-two-col" style={{ gridTemplateColumns: '1.5fr 1fr', alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {remainingForFreeShipping > 0 ? (
              <div style={{ background: 'var(--gold-100)', border: '1px solid var(--border-subtle)', padding: '12px 16px', fontSize: 13 }}>
                Add <strong>{formatINR(remainingForFreeShipping)}</strong> more to enjoy complimentary pan-India shipping.
              </div>
            ) : (
              <div style={{ background: 'var(--success-bg)', color: 'var(--success-text)', padding: '12px 16px', fontSize: 13 }}>
                Your order qualifies for complimentary pan-India insured shipping.
              </div>
            )}

            {cart.items.map((item) => (
              <div
                key={item.product}
                className="surface-card"
                style={{ display: 'flex', gap: 18, alignItems: 'center', padding: 16 }}
              >
                <Link to={`/product/${item.slug || item.product}`}>
                  <img
                    src={getMediaUrl(item.image)}
                    alt={item.name}
                    style={{ width: 92, height: 120, objectFit: 'cover', border: '1px solid var(--border-subtle)' }}
                  />
                </Link>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11, color: 'var(--ink-500)', textTransform: 'uppercase' }}>
                    SKU: {item.sku}
                  </div>
                  <Link
                    to={`/product/${item.slug || item.product}`}
                    style={{ fontFamily: 'var(--font-serif)', fontSize: 21, fontWeight: 600, display: 'block', marginBottom: 4 }}
                  >
                    {item.name}
                  </Link>
                  <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}>
                    {formatINR(item.price)}
                    {item.originalPrice > item.price && (
                      <span style={{ marginLeft: 8, fontSize: 12, color: 'var(--ink-400)', textDecoration: 'line-through', fontWeight: 400 }}>
                        {formatINR(item.originalPrice)}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ display: 'inline-flex', border: '1px solid var(--border-strong)' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => updateItemQuantity(item.product, item.quantity - 1)}
                      >
                        −
                      </button>
                      <span style={{ padding: '6px 12px', fontWeight: 600 }}>{item.quantity}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => updateItemQuantity(item.product, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--danger-text)' }}
                      onClick={() => removeItem(item.product)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                </div>

                <div style={{ textAlign: 'right', fontWeight: 700, fontSize: 16 }}>
                  {formatINR(item.lineTotal)}
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary Sidebar */}
          <div className="surface-card" style={{ position: 'sticky', top: 96 }}>
            <h2 style={{ fontSize: 24, marginBottom: 16 }}>Order Summary</h2>

            <form onSubmit={handleApplyCoupon} style={{ marginBottom: 18 }}>
              <label className="form-label">Promo / Privilege Code</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Try HERITAGE10 or FESTIVE500"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                />
                <button type="submit" className="btn btn-outline btn-sm" disabled={applying}>
                  <Tag size={14} /> Apply
                </button>
              </div>
              {cart.couponCode && (
                <div style={{ marginTop: 8, fontSize: 12, color: 'var(--success-text)', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Applied: <strong>{cart.couponCode}</strong></span>
                  <button
                    type="button"
                    style={{ background: 'none', border: 0, color: 'var(--maroon-800)', cursor: 'pointer', textDecoration: 'underline' }}
                    onClick={() => {
                      setCouponInput('');
                      applyCoupon('');
                    }}
                  >
                    Remove
                  </button>
                </div>
              )}
              {couponError && (
                <div style={{ marginTop: 6, fontSize: 12, color: 'var(--danger-text)' }}>{couponError}</div>
              )}
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, padding: '14px 0', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal ({cart.itemCount} item{cart.itemCount === 1 ? '' : 's'})</span>
                <span>{formatINR(cart.subtotal)}</span>
              </div>
              {cart.discountAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success-text)' }}>
                  <span>Coupon Discount ({cart.couponCode})</span>
                  <span>−{formatINR(cart.discountAmount)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Shipping</span>
                <span>{cart.shippingCharge === 0 ? 'Complimentary' : formatINR(cart.shippingCharge)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Estimated GST ({cart.taxRatePercent || 5}%)</span>
                <span>{formatINR(cart.taxAmount)}</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 700, padding: '16px 0' }}>
              <span>Total Payable (COD)</span>
              <span>{formatINR(cart.totalAmount)}</span>
            </div>

            <Link to="/checkout" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
              Proceed to Cash on Delivery Checkout <ArrowRight size={16} />
            </Link>
            <p style={{ fontSize: 12, color: 'var(--ink-500)', textAlign: 'center', marginTop: 10, marginBottom: 0 }}>
              All prices and stock quantities are verified on the server before confirmation.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
