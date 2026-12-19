import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Banknote, CheckCircle2, MapPin, MessageCircle, Printer, ShieldCheck } from 'lucide-react';
import { api, getMediaUrl } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { buildWhatsAppLink, formatDate, formatINR } from '../../utils/format.js';
import { SeoHead } from '../../components/common/SeoHead.jsx';

export function CheckoutPage() {
  const { user, isAuthenticated } = useAuth();
  const { cart, clearLocalCart, refreshCart } = useCart();
  const { settings } = useStore();
  const { showToast } = useToast();

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [addressForm, setAddressForm] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    landmark: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  // Unique idempotency key per checkout attempt to guarantee duplicate orders are blocked server-side
  const idempotencyKey = useMemo(
    () => `cod-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    []
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    api
      .get('/customer/addresses')
      .then((res) => {
        const list = res.data.addresses || [];
        setSavedAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setSelectedAddressId(def._id);
          setAddressForm({
            fullName: def.fullName,
            phone: def.phone,
            line1: def.line1,
            line2: def.line2 || '',
            landmark: def.landmark || '',
            city: def.city,
            state: def.state,
            postalCode: def.postalCode,
            country: def.country || 'India',
          });
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const handleSelectSaved = (addr) => {
    setSelectedAddressId(addr._id);
    setAddressForm({
      fullName: addr.fullName,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2 || '',
      landmark: addr.landmark || '',
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      country: addr.country || 'India',
    });
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (cart.items.length === 0) {
      showToast('Your shopping bag is empty.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        items: cart.items.map((i) => ({ productId: i.product, quantity: i.quantity })),
        shippingAddress: addressForm,
        couponCode: cart.couponCode || '',
        paymentMethod: 'COD',
        guestEmail: isAuthenticated ? user.email : guestEmail,
        customerNote,
        idempotencyKey,
      };

      const { data } = await api.post('/storefront/orders/checkout', payload);
      setConfirmedOrder(data.order);
      clearLocalCart();
      if (isAuthenticated) await refreshCart();
      showToast('Cash on Delivery order confirmed!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const waOrderUrl = buildWhatsAppLink(
      settings.whatsappNumber,
      `Namaste ${settings.storeName}! I just placed COD Order ${confirmedOrder.orderNumber} for ${formatINR(confirmedOrder.totalAmount)}. Please share dispatch updates.`
    );

    return (
      <div className="container" style={{ maxWidth: 820, paddingTop: 40, paddingBottom: 72 }}>
        <SeoHead title={`Order Confirmed ${confirmedOrder.orderNumber}`} />
        <div className="surface-card">
          <div style={{ textAlign: 'center', paddingBottom: 24, borderBottom: '1px solid var(--border-subtle)' }}>
            <CheckCircle2 size={44} color="var(--success-text)" style={{ margin: '0 auto 12px' }} />
            <span className="eyebrow" style={{ color: 'var(--gold-700)', marginBottom: 4 }}>
              Cash on Delivery Order Confirmed
            </span>
            <h1 style={{ fontSize: 34, marginBottom: 8 }}>Thank You, {confirmedOrder.shippingAddress.fullName}</h1>
            <p style={{ color: 'var(--ink-500)', margin: 0 }}>
              Order Number: <strong style={{ color: 'var(--ink-900)' }}>{confirmedOrder.orderNumber}</strong> ·
              Estimated Delivery: <strong>{formatDate(confirmedOrder.estimatedDeliveryDate)}</strong>
            </p>
          </div>

          <div className="form-grid-2" style={{ padding: '20px 0', borderBottom: '1px solid var(--border-subtle)' }}>
            <div>
              <div className="form-label" style={{ marginBottom: 6 }}>Shipping Address</div>
              <div style={{ fontSize: 14 }}>
                <div><strong>{confirmedOrder.shippingAddress.fullName}</strong></div>
                <div>{confirmedOrder.shippingAddress.line1}</div>
                {confirmedOrder.shippingAddress.line2 && <div>{confirmedOrder.shippingAddress.line2}</div>}
                <div>
                  {confirmedOrder.shippingAddress.city}, {confirmedOrder.shippingAddress.state} – {confirmedOrder.shippingAddress.postalCode}
                </div>
                <div>Phone: {confirmedOrder.shippingAddress.phone}</div>
              </div>
            </div>

            <div>
              <div className="form-label" style={{ marginBottom: 6 }}>Payment Details</div>
              <div style={{ fontSize: 14 }}>
                <div>Payment Method: <strong>Cash on Delivery (COD)</strong></div>
                <div>
                  Payment Status:{' '}
                  <span className="status-pill pill-warning">{confirmedOrder.paymentStatus}</span>
                </div>
                <div style={{ marginTop: 6 }}>
                  Order Status:{' '}
                  <span className="status-pill pill-info">{confirmedOrder.orderStatus}</span>
                </div>
                <div style={{ marginTop: 8, fontWeight: 700, fontSize: 16 }}>
                  Amount Payable at Delivery: {formatINR(confirmedOrder.totalAmount)}
                </div>
              </div>
            </div>
          </div>

          <div style={{ padding: '20px 0' }}>
            <div className="form-label" style={{ marginBottom: 10 }}>Ordered Sarees</div>
            {confirmedOrder.items.map((item) => (
              <div key={item.sku} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: 14 }}>
                <span>{item.name} × {item.quantity}</span>
                <strong>{formatINR(item.lineTotal)}</strong>
              </div>
            ))}
          </div>

          <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
            <Link to={`/track-order?orderNumber=${confirmedOrder.orderNumber}`} className="btn btn-primary">
              Track Order Status
            </Link>
            <a href={waOrderUrl} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
              <MessageCircle size={15} /> Order Enquiry on WhatsApp
            </a>
            <button type="button" className="btn btn-outline" onClick={() => window.print()}>
              <Printer size={15} /> Print Confirmation
            </button>
            {isAuthenticated && (
              <Link to="/account/orders" className="btn btn-ghost">View My Orders</Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="container" style={{ padding: '72px 24px', textAlign: 'center' }}>
        <h1>Your Shopping Bag Is Empty</h1>
        <p style={{ color: 'var(--ink-500)', marginBottom: 20 }}>Add a saree to proceed with Cash on Delivery checkout.</p>
        <Link to="/shop" className="btn btn-primary">Browse Sarees</Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 72 }}>
      <SeoHead title="Cash on Delivery Checkout" canonicalPath="/checkout" />
      <h1 style={{ fontSize: 36, marginBottom: 24 }}>Checkout — Cash on Delivery</h1>

      <form onSubmit={handlePlaceOrder} className="portal-two-col" style={{ gridTemplateColumns: '1.45fr 1fr', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Saved Addresses */}
          {savedAddresses.length > 0 && (
            <div className="surface-card">
              <h2 style={{ fontSize: 22, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={18} color="var(--maroon-800)" /> Select Saved Address
              </h2>
              <div className="form-grid-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr._id}
                    type="button"
                    onClick={() => handleSelectSaved(addr)}
                    style={{
                      textAlign: 'left',
                      padding: 14,
                      background: selectedAddressId === addr._id ? 'var(--maroon-100)' : 'var(--bg-ivory)',
                      border: `1.5px solid ${selectedAddressId === addr._id ? 'var(--maroon-800)' : 'var(--border-subtle)'}`,
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>{addr.fullName}</div>
                    <div style={{ fontSize: 13, color: 'var(--ink-700)' }}>
                      {addr.line1}, {addr.city}, {addr.state} – {addr.postalCode}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-500)', marginTop: 4 }}>{addr.phone}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Shipping Form */}
          <div className="surface-card">
            <h2 style={{ fontSize: 22, marginBottom: 16 }}>Shipping Information</h2>

            {!isAuthenticated && (
              <div className="form-group">
                <label className="form-label">Email Address (for order tracking &amp; confirmation)</label>
                <input
                  type="email"
                  required
                  className="form-input"
                  placeholder="you@example.com"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                />
              </div>
            )}

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Recipient Full Name *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={addressForm.fullName}
                  onChange={(e) => setAddressForm({ ...addressForm, fullName: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  className="form-input"
                  placeholder="+91 98765 43210"
                  value={addressForm.phone}
                  onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">House / Flat / Street Address *</label>
              <input
                type="text"
                required
                className="form-input"
                value={addressForm.line1}
                onChange={(e) => setAddressForm({ ...addressForm, line1: e.target.value })}
              />
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Area / Locality (Optional)</label>
                <input
                  type="text"
                  className="form-input"
                  value={addressForm.line2}
                  onChange={(e) => setAddressForm({ ...addressForm, line2: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Landmark (Optional)</label>
                <input
                  type="text"
                  className="form-input"
                  value={addressForm.landmark}
                  onChange={(e) => setAddressForm({ ...addressForm, landmark: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-3">
              <div className="form-group">
                <label className="form-label">City *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={addressForm.city}
                  onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">State *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={addressForm.state}
                  onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">6-Digit PIN Code *</label>
                <input
                  type="text"
                  required
                  pattern="[0-9]{6}"
                  title="Enter a valid 6-digit Indian PIN code"
                  className="form-input"
                  placeholder="411004"
                  value={addressForm.postalCode}
                  onChange={(e) => setAddressForm({ ...addressForm, postalCode: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Delivery / Gift Note (Optional)</label>
              <textarea
                className="form-textarea"
                style={{ minHeight: 68 }}
                placeholder="Any delivery timing preference or gift wrapping message..."
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
              />
            </div>
          </div>

          {/* Strictly Cash on Delivery Only Payment Section */}
          <div className="surface-card">
            <h2 style={{ fontSize: 22, marginBottom: 14 }}>Payment Method</h2>
            <div
              style={{
                border: '1.5px solid var(--maroon-800)',
                background: 'var(--maroon-100)',
                padding: 16,
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
              }}
            >
              <input type="radio" checked readOnly style={{ marginTop: 4 }} />
              <div>
                <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Banknote size={17} color="var(--maroon-800)" /> Cash on Delivery (COD)
                </div>
                <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--ink-700)' }}>
                  Pay in cash when your handwoven saree arrives at your doorstep. Payment status remains{' '}
                  <strong>Pending</strong> until collected by our delivery partner and verified by store administration.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Authoritative Order Review */}
        <div className="surface-card" style={{ position: 'sticky', top: 96 }}>
          <h2 style={{ fontSize: 22, marginBottom: 16 }}>Review Order ({cart.itemCount})</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
            {cart.items.map((item) => (
              <div key={item.product} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <img
                  src={getMediaUrl(item.image)}
                  alt={item.name}
                  style={{ width: 52, height: 68, objectFit: 'cover', border: '1px solid var(--border-subtle)' }}
                />
                <div style={{ flex: 1, fontSize: 13 }}>
                  <div style={{ fontWeight: 600 }}>{item.name}</div>
                  <div style={{ color: 'var(--ink-500)' }}>Qty: {item.quantity} × {formatINR(item.price)}</div>
                </div>
                <strong style={{ fontSize: 13 }}>{formatINR(item.lineTotal)}</strong>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14, padding: '14px 0', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Subtotal</span><span>{formatINR(cart.subtotal)}</span>
            </div>
            {cart.discountAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success-text)' }}>
                <span>Discount ({cart.couponCode})</span><span>−{formatINR(cart.discountAmount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Shipping</span><span>{cart.shippingCharge === 0 ? 'Complimentary' : formatINR(cart.shippingCharge)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Tax (GST {cart.taxRatePercent || 5}%)</span><span>{formatINR(cart.taxAmount)}</span>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 700, padding: '16px 0' }}>
            <span>COD Total Payable</span>
            <span>{formatINR(cart.totalAmount)}</span>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Confirming Order...' : 'Confirm Cash on Delivery Order'}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center', marginTop: 12, fontSize: 12, color: 'var(--ink-500)' }}>
            <ShieldCheck size={14} /> Server-verified stock &amp; duplicate order protection
          </div>
        </div>
      </form>
    </div>
  );
}
