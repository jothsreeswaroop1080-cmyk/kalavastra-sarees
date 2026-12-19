import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Truck, Search, MessageCircle } from 'lucide-react';
import { api } from '../../services/api.js';
import { useStore } from '../../context/StoreContext.jsx';
import { buildWhatsAppLink, formatDate, formatDateTime, formatINR, getStatusPillClass } from '../../utils/format.js';
import { SeoHead } from '../../components/common/SeoHead.jsx';

export function TrackOrderPage() {
  const [params] = useSearchParams();
  const { settings } = useStore();

  const [orderNumber, setOrderNumber] = useState(params.get('orderNumber') || '');
  const [contact, setContact] = useState('');
  const [tracking, setTracking] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const performLookup = async (ordNo, contactVal) => {
    if (!ordNo.trim()) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/storefront/orders/track', {
        params: { orderNumber: ordNo.trim(), contact: contactVal.trim() },
      });
      setTracking(data.tracking);
    } catch (err) {
      setTracking(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = params.get('orderNumber');
    if (initial) {
      performLookup(initial, '');
    }
  }, [params]);

  const handleSubmit = (e) => {
    e.preventDefault();
    performLookup(orderNumber, contact);
  };

  return (
    <div className="container" style={{ maxWidth: 820, paddingTop: 40, paddingBottom: 72 }}>
      <SeoHead
        title="Track Your Saree Order"
        description="Check the dispatch status, courier details, and estimated delivery date of your KalaVastra Cash on Delivery order."
        canonicalPath="/track-order"
      />
      <span className="eyebrow" style={{ color: 'var(--gold-700)', marginBottom: 6 }}>Dispatch Updates</span>
      <h1 style={{ fontSize: 38, marginBottom: 10 }}>Track Your Order</h1>
      <p style={{ color: 'var(--ink-500)', marginBottom: 26 }}>
        Enter your KalaVastra order number (for example, <strong>KV-261214-E5F6</strong>) along with your registered email or last 4 digits of your phone number.
      </p>

      <form onSubmit={handleSubmit} className="surface-card" style={{ marginBottom: 28 }}>
        <div className="form-grid-2">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Order Number *</label>
            <input
              type="text"
              required
              className="form-input"
              placeholder="KV-261214-E5F6"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Email or Phone (Last 4 Digits)</label>
            <input
              type="text"
              className="form-input"
              placeholder="ananya@example.com or 4556"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
            />
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            <Search size={15} /> {loading ? 'Searching...' : 'Track Order'}
          </button>
        </div>
      </form>

      {error && (
        <div className="surface-card" style={{ borderColor: 'var(--danger-text)', color: 'var(--danger-text)', marginBottom: 20 }}>
          {error}
        </div>
      )}

      {tracking && (
        <div className="surface-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingBottom: 16, borderBottom: '1px solid var(--border-subtle)' }}>
            <div>
              <h2 style={{ fontSize: 26 }}>{tracking.orderNumber}</h2>
              <div style={{ fontSize: 13, color: 'var(--ink-500)' }}>
                Destination: {tracking.shippingCity} · {tracking.itemCount} item(s) · {formatINR(tracking.totalAmount)} ({tracking.paymentMethod})
              </div>
            </div>
            <span className={getStatusPillClass(tracking.orderStatus)}>{tracking.orderStatus}</span>
          </div>

          <div className="form-grid-3" style={{ padding: '18px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: 14 }}>
            <div>
              <div className="form-label">Courier Partner</div>
              <strong>{tracking.courierName || 'Assigned upon dispatch'}</strong>
            </div>
            <div>
              <div className="form-label">Tracking Reference</div>
              <strong>{tracking.trackingNumber || 'Pending dispatch'}</strong>
            </div>
            <div>
              <div className="form-label">Estimated Delivery</div>
              <strong>{formatDate(tracking.estimatedDeliveryDate)}</strong>
            </div>
          </div>

          <p style={{ fontSize: 12, color: 'var(--ink-500)', margin: '12px 0 18px', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Truck size={14} /> Note: Status updates are maintained directly by our dispatch team upon courier handover (live third-party courier API telemetry is excluded in free-tier mode).
          </p>

          <h3 style={{ fontSize: 20, marginBottom: 14 }}>Milestone History</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
            {tracking.statusHistory.map((step, idx) => (
              <div key={idx} style={{ paddingLeft: 14, borderLeft: '2px solid var(--maroon-800)', fontSize: 14 }}>
                <strong>{step.status}</strong>{' '}
                <span style={{ fontSize: 12, color: 'var(--ink-500)' }}>({formatDateTime(step.updatedAt)})</span>
                {step.note && <div style={{ color: 'var(--ink-700)', fontSize: 13 }}>{step.note}</div>}
              </div>
            ))}
          </div>

          <a
            href={buildWhatsAppLink(
              settings.whatsappNumber,
              `Namaste ${settings.storeName}! Could you share an update on my order ${tracking.orderNumber}?`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-sm"
          >
            <MessageCircle size={15} /> Ask About This Order on WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}
