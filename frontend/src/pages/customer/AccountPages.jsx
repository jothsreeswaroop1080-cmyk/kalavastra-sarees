import { useEffect, useState } from 'react';
import { Link, NavLink, useParams } from 'react-router-dom';
import { MapPin, Package, User, Trash2, Printer, MessageCircle, RotateCcw, XCircle } from 'lucide-react';
import { api, getMediaUrl } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { buildWhatsAppLink, formatDate, formatDateTime, formatINR, getStatusPillClass } from '../../utils/format.js';
import { SeoHead } from '../../components/common/SeoHead.jsx';

function AccountShell({ title, children }) {
  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 72 }}>
      <SeoHead title={title} />
      <h1 style={{ fontSize: 36, marginBottom: 22 }}>{title}</h1>
      <div className="catalogue-layout" style={{ gridTemplateColumns: '230px minmax(0, 1fr)' }}>
        <nav className="surface-card no-print" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <NavLink to="/account" end className={({ isActive }) => `btn btn-ghost ${isActive ? 'active' : ''}`} style={{ justifyContent: 'flex-start' }}>
            <User size={15} /> Profile &amp; Security
          </NavLink>
          <NavLink to="/account/addresses" className="btn btn-ghost" style={{ justifyContent: 'flex-start' }}>
            <MapPin size={15} /> Saved Addresses
          </NavLink>
          <NavLink to="/account/orders" className="btn btn-ghost" style={{ justifyContent: 'flex-start' }}>
            <Package size={15} /> My Orders
          </NavLink>
        </nav>
        <div>{children}</div>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', profile);
      await refreshUser();
      showToast('Profile updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const updatePassword = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/change-password', pwd);
      setPwd({ currentPassword: '', newPassword: '' });
      showToast(data.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <AccountShell title="My Profile">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="surface-card">
          <h2 style={{ fontSize: 22, marginBottom: 16 }}>Personal Details</h2>
          <form onSubmit={saveProfile}>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" required value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input className="form-input" disabled value={user?.email || ''} />
              </div>
            </div>
            <div className="form-group" style={{ maxWidth: 320 }}>
              <label className="form-label">Mobile Number</label>
              <input className="form-input" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary btn-sm">Save Changes</button>
          </form>
        </div>

        <div className="surface-card">
          <h2 style={{ fontSize: 22, marginBottom: 16 }}>Change Password</h2>
          <form onSubmit={updatePassword} className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input type="password" required className="form-input" value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">New Password (min 8 chars)</label>
              <input type="password" required minLength={8} className="form-input" value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} />
            </div>
            <div>
              <button type="submit" className="btn btn-secondary btn-sm">Update Password</button>
            </div>
          </form>
        </div>
      </div>
    </AccountShell>
  );
}

export function AddressesPage() {
  const { showToast } = useToast();
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    line1: '',
    line2: '',
    landmark: '',
    city: '',
    state: '',
    postalCode: '',
    addressType: 'home',
    isDefault: false,
  });

  const loadAddresses = () => {
    api.get('/customer/addresses').then((res) => setAddresses(res.data.addresses || []));
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/customer/addresses', form);
      showToast('Address saved.', 'success');
      setForm({ fullName: '', phone: '', line1: '', line2: '', landmark: '', city: '', state: '', postalCode: '', addressType: 'home', isDefault: false });
      loadAddresses();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/customer/addresses/${id}`);
      showToast('Address removed.');
      loadAddresses();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <AccountShell title="Saved Shipping Addresses">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="form-grid-2">
          {addresses.map((addr) => (
            <div key={addr._id} className="surface-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <strong>{addr.fullName}</strong>
                {addr.isDefault && <span className="status-pill pill-success">Default</span>}
              </div>
              <div style={{ fontSize: 13, color: 'var(--ink-700)', marginBottom: 10 }}>
                {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}<br />
                {addr.city}, {addr.state} – {addr.postalCode}<br />
                Phone: {addr.phone}
              </div>
              <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger-text)', paddingLeft: 0 }} onClick={() => handleDelete(addr._id)}>
                <Trash2 size={14} /> Delete Address
              </button>
            </div>
          ))}
        </div>

        <div className="surface-card">
          <h2 style={{ fontSize: 22, marginBottom: 16 }}>Add New Shipping Address</h2>
          <form onSubmit={handleAdd}>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input required className="form-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone *</label>
                <input required className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address Line 1 *</label>
              <input required className="form-input" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} />
            </div>
            <div className="form-grid-3">
              <div className="form-group">
                <label className="form-label">City *</label>
                <input required className="form-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">State *</label>
                <input required className="form-input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">PIN Code *</label>
                <input required pattern="[0-9]{6}" className="form-input" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} />
              </div>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, fontSize: 13 }}>
              <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />
              Set as default shipping address
            </label>
            <button type="submit" className="btn btn-primary btn-sm">Save Address</button>
          </form>
        </div>
      </div>
    </AccountShell>
  );
}

export function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/customer/orders')
      .then((res) => setOrders(res.data.orders || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AccountShell title="My Orders">
      {loading ? (
        <div className="surface-card">Loading order history...</div>
      ) : orders.length === 0 ? (
        <div className="surface-card" style={{ textAlign: 'center', padding: 48 }}>
          <h3>No Orders Yet</h3>
          <p style={{ color: 'var(--ink-500)', marginBottom: 18 }}>Explore our handcrafted saree collections and place your first COD order.</p>
          <Link to="/shop" className="btn btn-primary">Shop Sarees</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {orders.map((order) => (
            <div key={order._id} className="surface-card">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingBottom: 12, borderBottom: '1px solid var(--border-subtle)' }}>
                <div>
                  <strong style={{ fontSize: 16 }}>{order.orderNumber}</strong>
                  <span style={{ marginLeft: 10, fontSize: 12, color: 'var(--ink-500)' }}>
                    Placed {formatDate(order.createdAt)}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span className={getStatusPillClass(order.orderStatus)}>{order.orderStatus}</span>
                  <span className={getStatusPillClass(order.paymentStatus)}>COD: {order.paymentStatus}</span>
                </div>
              </div>

              <div style={{ padding: '14px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <img
                    src={getMediaUrl(order.items[0]?.image)}
                    alt={order.items[0]?.name}
                    style={{ width: 54, height: 70, objectFit: 'cover', border: '1px solid var(--border-subtle)' }}
                  />
                  <div>
                    <div style={{ fontWeight: 600 }}>{order.items[0]?.name}</div>
                    {order.items.length > 1 && (
                      <div style={{ fontSize: 12, color: 'var(--ink-500)' }}>+{order.items.length - 1} more saree(s)</div>
                    )}
                    <div style={{ fontSize: 13, marginTop: 4 }}>
                      Total Payable: <strong>{formatINR(order.totalAmount)}</strong>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <Link to={`/account/orders/${order._id}`} className="btn btn-secondary btn-sm">
                    View Details
                  </Link>
                  <Link to={`/track-order?orderNumber=${order.orderNumber}`} className="btn btn-outline btn-sm">
                    Track
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AccountShell>
  );
}

export function OrderDetailPage() {
  const { id } = useParams();
  const { settings } = useStore();
  const { showToast } = useToast();
  const [order, setOrder] = useState(null);
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionMode, setActionMode] = useState(''); // 'cancel' | 'return'
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [returnType, setReturnType] = useState('return');

  const loadOrder = () => {
    api
      .get(`/customer/orders/${id}`)
      .then((res) => {
        setOrder(res.data.order);
        setReturns(res.data.returnRequests || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  const submitRequest = async (e) => {
    e.preventDefault();
    try {
      if (actionMode === 'cancel') {
        await api.post(`/customer/orders/${id}/cancel-request`, { reason, details });
        showToast('Cancellation request submitted.', 'success');
      } else {
        await api.post(`/customer/orders/${id}/return-request`, { type: returnType, reason, details });
        showToast('Return/exchange request submitted.', 'success');
      }
      setActionMode('');
      setReason('');
      setDetails('');
      loadOrder();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <AccountShell title="Order Details"><div className="surface-card">Loading...</div></AccountShell>;
  if (!order) return <AccountShell title="Order Not Found"><div className="surface-card">Order not found.</div></AccountShell>;

  const canCancel = ['Placed', 'Confirmed', 'Processing'].includes(order.orderStatus);
  const canReturn = order.orderStatus === 'Delivered';
  const waUrl = buildWhatsAppLink(
    settings.whatsappNumber,
    `Namaste ${settings.storeName}! I need help with my COD Order ${order.orderNumber} (Status: ${order.orderStatus}).`
  );

  return (
    <AccountShell title={`Order ${order.orderNumber}`}>
      <div className="surface-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, paddingBottom: 16, borderBottom: '1px solid var(--border-subtle)' }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--ink-500)' }}>Placed on {formatDateTime(order.createdAt)}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <span className={getStatusPillClass(order.orderStatus)}>{order.orderStatus}</span>
              <span className={getStatusPillClass(order.paymentStatus)}>COD Payment: {order.paymentStatus}</span>
            </div>
          </div>
          <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Print Invoice
            </button>
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm">
              <MessageCircle size={14} /> WhatsApp Help
            </a>
            {canCancel && (
              <button type="button" className="btn btn-outline btn-sm" style={{ color: 'var(--danger-text)' }} onClick={() => setActionMode('cancel')}>
                <XCircle size={14} /> Request Cancel
              </button>
            )}
            {canReturn && (
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setActionMode('return')}>
                <RotateCcw size={14} /> Request Return/Exchange
              </button>
            )}
          </div>
        </div>

        {/* Cancel / Return Modal Inline Form */}
        {actionMode && (
          <form onSubmit={submitRequest} style={{ background: 'var(--bg-cream)', padding: 18, margin: '18px 0', border: '1px solid var(--border-strong)' }}>
            <h3 style={{ fontSize: 20, marginBottom: 12 }}>
              {actionMode === 'cancel' ? 'Request Order Cancellation' : 'Request Return or Exchange'}
            </h3>
            {actionMode === 'return' && (
              <div className="form-group">
                <label className="form-label">Request Type</label>
                <select className="form-select" value={returnType} onChange={(e) => setReturnType(e.target.value)}>
                  <option value="return">Return &amp; Refund</option>
                  <option value="exchange">Exchange for Another Saree</option>
                </select>
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Reason *</label>
              <input required className="form-input" placeholder="e.g., Changed colour preference / Damaged weaving" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Additional Details</label>
              <textarea className="form-textarea" value={details} onChange={(e) => setDetails(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary btn-sm">Submit Request</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActionMode('')}>Cancel</button>
            </div>
          </form>
        )}

        {/* Shipping & Tracking */}
        <div className="form-grid-2" style={{ padding: '18px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: 14 }}>
          <div>
            <div className="form-label" style={{ marginBottom: 6 }}>Delivery Address</div>
            <strong>{order.shippingAddress.fullName}</strong><br />
            {order.shippingAddress.line1}<br />
            {order.shippingAddress.city}, {order.shippingAddress.state} – {order.shippingAddress.postalCode}<br />
            Phone: {order.shippingAddress.phone}
          </div>
          <div>
            <div className="form-label" style={{ marginBottom: 6 }}>Dispatch &amp; Courier</div>
            <div>Courier: <strong>{order.courierName || 'Awaiting Dispatch'}</strong></div>
            <div>Tracking Number: <strong>{order.trackingNumber || 'Not assigned yet'}</strong></div>
            <div>Estimated Delivery: <strong>{formatDate(order.estimatedDeliveryDate)}</strong></div>
          </div>
        </div>

        {/* Line Items */}
        <div style={{ padding: '18px 0' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Saree</th>
                <th>SKU</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Line Total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.sku}>
                  <td>{item.name}</td>
                  <td>{item.sku}</td>
                  <td>{item.quantity}</td>
                  <td>{formatINR(item.price)}</td>
                  <td><strong>{formatINR(item.lineTotal)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ maxWidth: 320, marginLeft: 'auto', marginTop: 16, fontSize: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><span>{formatINR(order.subtotal)}</span></div>
            {order.discountAmount > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success-text)' }}><span>Discount</span><span>−{formatINR(order.discountAmount)}</span></div>}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Shipping</span><span>{order.shippingCharge === 0 ? 'Free' : formatINR(order.shippingCharge)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Tax</span><span>{formatINR(order.taxAmount)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 16, borderTop: '1px solid var(--border-subtle)', paddingTop: 8 }}>
              <span>Total (COD)</span><span>{formatINR(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Status Timeline */}
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 16 }}>
          <h3 style={{ fontSize: 20, marginBottom: 12 }}>Order Timeline</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {order.statusHistory.map((h, i) => (
              <div key={i} style={{ fontSize: 13, paddingLeft: 14, borderLeft: '2px solid var(--gold-600)' }}>
                <strong>{h.status}</strong> · <span style={{ color: 'var(--ink-500)' }}>{formatDateTime(h.updatedAt)}</span>
                {h.note && <div style={{ color: 'var(--ink-700)' }}>{h.note}</div>}
              </div>
            ))}
          </div>
        </div>

        {returns.length > 0 && (
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 16, marginTop: 18 }}>
            <h3 style={{ fontSize: 20, marginBottom: 10 }}>Cancellation / Return Requests</h3>
            {returns.map((r) => (
              <div key={r._id} style={{ background: 'var(--bg-cream)', padding: 12, fontSize: 13, marginBottom: 8 }}>
                <strong>{r.type.toUpperCase()}</strong> — <span className={getStatusPillClass(r.status)}>{r.status}</span>{' '}
                (Refund Status: {r.refundStatus})
                <div style={{ marginTop: 4 }}>Reason: {r.reason}</div>
                {r.adminNote && <div style={{ color: 'var(--ink-700)', marginTop: 4 }}>Admin Note: {r.adminNote}</div>}
              </div>
            ))}
          </div>
        )}
      </div>
    </AccountShell>
  );
}
