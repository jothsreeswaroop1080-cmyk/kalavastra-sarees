import { useEffect, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { api } from '../../services/api.js';
import { useStore } from '../../context/StoreContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate, formatDateTime, formatINR, getStatusPillClass } from '../../utils/format.js';
import { SeoHead } from '../../components/common/SeoHead.jsx';

// 1. CUSTOMER & STAFF ACCOUNTS
export function AdminCustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [detail, setDetail] = useState(null);

  const load = () => {
    api.get('/admin/customers', { params: { search: search || undefined } }).then((res) => setCustomers(res.data.customers || []));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleActive = async (id) => {
    try {
      const { data } = await api.put(`/admin/customers/${id}/toggle-active`);
      showToast(data.message, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const viewHistory = async (id) => {
    const { data } = await api.get(`/admin/customers/${id}`);
    setDetail(data);
  };

  return (
    <div>
      <SeoHead title="Customer Management" />
      <h1 style={{ fontSize: 28, marginBottom: 18 }}>Customers &amp; Uploader Accounts</h1>

      <div className="portal-panel" style={{ padding: 14 }}>
        <form onSubmit={(e) => { e.preventDefault(); load(); }} style={{ display: 'flex', gap: 8 }}>
          <input className="form-input" style={{ maxWidth: 300 }} placeholder="Search name, email, phone..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="submit" className="btn btn-outline btn-sm">Search</button>
        </form>
      </div>

      {detail && (
        <div className="portal-panel" style={{ borderColor: 'var(--maroon-800)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            <div>
              <h2 style={{ fontSize: 22 }}>{detail.customer.name}</h2>
              <div style={{ fontSize: 13, color: 'var(--ink-500)' }}>{detail.customer.email} · {detail.customer.phone || 'No phone'}</div>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDetail(null)}>Close</button>
          </div>
          <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
            Order History ({detail.orders.length})
          </h3>
          {detail.orders.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--ink-500)' }}>No orders placed by this account.</p>
          ) : (
            <table className="data-table">
              <thead><tr><th>Order #</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {detail.orders.map((o) => (
                  <tr key={o._id}>
                    <td><strong>{o.orderNumber}</strong></td>
                    <td>{formatDate(o.createdAt)}</td>
                    <td>{formatINR(o.totalAmount)}</td>
                    <td><span className={getStatusPillClass(o.orderStatus)}>{o.orderStatus}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Orders</th>
              <th>Total Spent</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c._id}>
                <td><strong>{c.name}</strong><div style={{ fontSize: 11, color: 'var(--ink-500)' }}>{c.phone}</div></td>
                <td>{c.email}</td>
                <td><span className="status-pill pill-neutral">{c.role}</span></td>
                <td>{c.orderCount}</td>
                <td>{formatINR(c.totalSpent)}</td>
                <td><span className={getStatusPillClass(c.isActive ? 'active' : 'inactive')}>{c.isActive ? 'Active' : 'Disabled'}</span></td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => viewHistory(c._id)}>Orders</button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleActive(c._id)}>
                      {c.isActive ? 'Disable' : 'Reactivate'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 2. COUPONS & PROMOTIONS
export function AdminCouponsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 2500,
    maxDiscountAmount: 2000,
    validFrom: new Date().toISOString().slice(0, 10),
    validUntil: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
    usageLimit: 100,
  });

  const load = () => api.get('/admin/coupons').then((res) => setCoupons(res.data.coupons || []));
  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/coupons', form);
      showToast('Coupon created.', 'success');
      setForm({ ...form, code: '', description: '' });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleActive = async (c) => {
    await api.put(`/admin/coupons/${c._id}`, { isActive: !c.isActive });
    load();
  };

  const remove = async (id) => {
    await api.delete(`/admin/coupons/${id}`);
    showToast('Coupon removed.');
    load();
  };

  return (
    <div>
      <SeoHead title="Coupons & Promotions" />
      <h1 style={{ fontSize: 28, marginBottom: 18 }}>Coupons &amp; Promotions</h1>

      <form onSubmit={handleCreate} className="portal-panel">
        <h2 className="portal-panel__title" style={{ marginBottom: 14 }}>Create Promo Code</h2>
        <div className="form-grid-3">
          <div className="form-group">
            <label className="form-label">Coupon Code *</label>
            <input required className="form-input" placeholder="DIWALI15" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
          </div>
          <div className="form-group">
            <label className="form-label">Discount Type</label>
            <select className="form-select" value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}>
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Flat Amount (₹)</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Discount Value *</label>
            <input type="number" required min="1" className="form-input" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} />
          </div>
        </div>
        <div className="form-grid-3">
          <div className="form-group">
            <label className="form-label">Min Order Amount (₹)</label>
            <input type="number" className="form-input" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Valid From</label>
            <input type="date" required className="form-input" value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Valid Until</label>
            <input type="date" required className="form-input" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} />
          </div>
        </div>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Usage Limit</label>
            <input type="number" className="form-input" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <input className="form-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
        </div>
        <button type="submit" className="btn btn-primary btn-sm">Create Coupon</button>
      </form>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>Code</th><th>Discount</th><th>Min Order</th><th>Validity</th><th>Usage</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c._id}>
                <td><strong>{c.code}</strong><div style={{ fontSize: 11, color: 'var(--ink-500)' }}>{c.description}</div></td>
                <td>{c.discountType === 'percentage' ? `${c.discountValue}%` : formatINR(c.discountValue)}</td>
                <td>{formatINR(c.minOrderAmount)}</td>
                <td style={{ fontSize: 12 }}>{formatDate(c.validFrom)} → {formatDate(c.validUntil)}</td>
                <td>{c.usedCount} / {c.usageLimit || '∞'}</td>
                <td><span className={getStatusPillClass(c.isActive ? 'active' : 'inactive')}>{c.isActive ? 'Active' : 'Paused'}</span></td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => toggleActive(c)}>
                      {c.isActive ? 'Pause' : 'Activate'}
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger-text)' }} onClick={() => remove(c._id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 3. BANNERS & REVIEWS MODERATION
export function AdminBannersReviewsPage() {
  const { showToast } = useToast();
  const [banners, setBanners] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [bForm, setBForm] = useState({
    eyebrow: '',
    title: '',
    subtitle: '',
    image: '/images/sarees/hero-banarasi-crimson.jpg',
    ctaLabel: 'Shop Collection',
    ctaLink: '/shop',
    placement: 'hero',
  });

  const load = () => {
    Promise.all([api.get('/admin/banners'), api.get('/admin/reviews')]).then(([bRes, rRes]) => {
      setBanners(bRes.data.banners || []);
      setReviews(rRes.data.reviews || []);
    });
  };

  useEffect(() => { load(); }, []);

  const addBanner = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/banners', bForm);
      showToast('Homepage banner added.', 'success');
      setBForm({ ...bForm, eyebrow: '', title: '', subtitle: '' });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <SeoHead title="Banners & Review Moderation" />
      <h1 style={{ fontSize: 28, marginBottom: 18 }}>Homepage Banners &amp; Customer Reviews</h1>

      <form onSubmit={addBanner} className="portal-panel">
        <h2 className="portal-panel__title" style={{ marginBottom: 14 }}>Add Homepage Banner</h2>
        <div className="form-grid-3">
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input required className="form-input" value={bForm.title} onChange={(e) => setBForm({ ...bForm, title: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Eyebrow</label>
            <input className="form-input" value={bForm.eyebrow} onChange={(e) => setBForm({ ...bForm, eyebrow: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Placement</label>
            <select className="form-select" value={bForm.placement} onChange={(e) => setBForm({ ...bForm, placement: e.target.value })}>
              <option value="hero">Hero Slider</option>
              <option value="promo">Editorial Promo Split</option>
            </select>
          </div>
        </div>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Image URL *</label>
            <input required className="form-input" value={bForm.image} onChange={(e) => setBForm({ ...bForm, image: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">CTA Link</label>
            <input className="form-input" value={bForm.ctaLink} onChange={(e) => setBForm({ ...bForm, ctaLink: e.target.value })} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Subtitle</label>
          <input className="form-input" value={bForm.subtitle} onChange={(e) => setBForm({ ...bForm, subtitle: e.target.value })} />
        </div>
        <button type="submit" className="btn btn-primary btn-sm">Add Banner</button>
      </form>

      <div className="portal-panel">
        <h2 className="portal-panel__title" style={{ marginBottom: 12 }}>Active Banners ({banners.length})</h2>
        <table className="data-table">
          <thead><tr><th>Title</th><th>Placement</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {banners.map((b) => (
              <tr key={b._id}>
                <td><strong>{b.title}</strong><div style={{ fontSize: 11, color: 'var(--ink-500)' }}>{b.ctaLink}</div></td>
                <td>{b.placement}</td>
                <td><span className={getStatusPillClass(b.isActive ? 'active' : 'inactive')}>{b.isActive ? 'Active' : 'Hidden'}</span></td>
                <td>
                  <button type="button" className="btn btn-outline btn-sm" onClick={async () => { await api.put(`/admin/banners/${b._id}`, { isActive: !b.isActive }); load(); }}>
                    Toggle
                  </button>{' '}
                  <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger-text)' }} onClick={async () => { await api.delete(`/admin/banners/${b._id}`); load(); }}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="portal-panel">
        <h2 className="portal-panel__title" style={{ marginBottom: 12 }}>Customer Reviews Moderation ({reviews.length})</h2>
        <table className="data-table">
          <thead><tr><th>Product</th><th>Patron</th><th>Rating</th><th>Comment</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {reviews.map((r) => (
              <tr key={r._id}>
                <td><strong>{r.product?.name || '—'}</strong></td>
                <td>{r.user?.name}</td>
                <td>{r.rating} ★</td>
                <td style={{ maxWidth: 320, fontSize: 13 }}>{r.comment}</td>
                <td><span className={getStatusPillClass(r.isApproved ? 'approved' : 'inactive')}>{r.isApproved ? 'Visible' : 'Hidden'}</span></td>
                <td>
                  <button type="button" className="btn btn-outline btn-sm" onClick={async () => { await api.put(`/admin/reviews/${r._id}/toggle`); load(); }}>
                    {r.isApproved ? 'Hide' : 'Approve'}
                  </button>{' '}
                  <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger-text)' }} onClick={async () => { await api.delete(`/admin/reviews/${r._id}`); load(); }}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 4. SUPPORT INQUIRIES
export function AdminInquiriesPage() {
  const { showToast } = useToast();
  const [inquiries, setInquiries] = useState([]);
  const load = () => api.get('/admin/inquiries').then((res) => setInquiries(res.data.inquiries || []));
  useEffect(() => { load(); }, []);

  const updateStatus = async (id, status) => {
    await api.put(`/admin/inquiries/${id}`, { status });
    showToast(`Marked inquiry as ${status}.`, 'success');
    load();
  };

  return (
    <div>
      <SeoHead title="Customer Support Inquiries" />
      <h1 style={{ fontSize: 28, marginBottom: 18 }}>Customer Support Inquiries</h1>
      <div className="data-table-wrap">
        <table className="data-table">
          <thead><tr><th>Date</th><th>Patron</th><th>Subject &amp; Message</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {inquiries.map((inq) => (
              <tr key={inq._id}>
                <td>{formatDate(inq.createdAt)}</td>
                <td><strong>{inq.name}</strong><div style={{ fontSize: 11 }}>{inq.email} {inq.phone}</div></td>
                <td style={{ maxWidth: 380 }}><strong>{inq.subject}</strong><div style={{ fontSize: 12, color: 'var(--ink-700)' }}>{inq.message}</div></td>
                <td><span className={getStatusPillClass(inq.status)}>{inq.status}</span></td>
                <td>
                  <select className="form-select" style={{ width: 140 }} value={inq.status} onChange={(e) => updateStatus(inq._id, e.target.value)}>
                    <option value="New">New</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 5. REPORTS, EXPORTS & ACTIVITY AUDIT LOG
export function AdminReportsPage() {
  const { showToast } = useToast();
  const [report, setReport] = useState(null);

  useEffect(() => {
    api.get('/admin/reports').then((res) => setReport(res.data));
  }, []);

  const downloadCsv = async (type) => {
    try {
      const res = await api.get('/admin/reports/export', { params: { type }, responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `kalavastra-${type}-report.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (!report) return <div className="portal-panel">Compiling live business reports...</div>;

  return (
    <div>
      <SeoHead title="Sales & Inventory Reports" />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ fontSize: 28 }}>Reports, Exports &amp; Audit Trail</h1>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => downloadCsv('orders')}>
            <Download size={14} /> Export Orders CSV
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => downloadCsv('inventory')}>
            <Download size={14} /> Export Inventory CSV
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => downloadCsv('customers')}>
            <Download size={14} /> Export Customers CSV
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-card__label">Daily Sales (24h)</div>
          <div className="kpi-card__value">{formatINR(report.salesSummary.daily.revenue)}</div>
          <div className="kpi-card__sub">{report.salesSummary.daily.orders} orders</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__label">Weekly Sales (7d)</div>
          <div className="kpi-card__value">{formatINR(report.salesSummary.weekly.revenue)}</div>
          <div className="kpi-card__sub">{report.salesSummary.weekly.orders} orders</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__label">Monthly Sales (30d)</div>
          <div className="kpi-card__value">{formatINR(report.salesSummary.monthly.revenue)}</div>
          <div className="kpi-card__sub">COD Collected: {formatINR(report.salesSummary.monthly.codCollected)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__label">Inventory Valuation</div>
          <div className="kpi-card__value">{formatINR(report.inventorySummary.inventoryValue)}</div>
          <div className="kpi-card__sub">{report.inventorySummary.totalUnits} units across {report.inventorySummary.totalSkus} SKUs</div>
        </div>
      </div>

      <div className="portal-two-col">
        <div className="portal-panel">
          <h2 className="portal-panel__title" style={{ marginBottom: 12 }}>Best-Selling Sarees</h2>
          <table className="data-table">
            <thead><tr><th>Saree</th><th>Category</th><th>Sold</th><th>Stock</th></tr></thead>
            <tbody>
              {report.bestSellers.map((p) => (
                <tr key={p._id}>
                  <td><strong>{p.name}</strong><div style={{ fontSize: 11 }}>{p.sku}</div></td>
                  <td>{p.category?.name}</td>
                  <td><strong>{p.soldCount}</strong></td>
                  <td>{p.stock}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="portal-panel">
          <h2 className="portal-panel__title" style={{ marginBottom: 12 }}>Top Patrons</h2>
          <table className="data-table">
            <thead><tr><th>Customer</th><th>Orders</th><th>Total Spent</th></tr></thead>
            <tbody>
              {report.topCustomers.map((c) => (
                <tr key={c._id}>
                  <td><strong>{c.name}</strong><div style={{ fontSize: 11 }}>{c.email}</div></td>
                  <td>{c.orders}</td>
                  <td><strong>{formatINR(c.totalSpent)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="portal-panel">
        <h2 className="portal-panel__title" style={{ marginBottom: 12 }}>System &amp; Approval Activity Audit Log</h2>
        <table className="data-table">
          <thead><tr><th>Time</th><th>Actor</th><th>Role</th><th>Action</th><th>Summary</th></tr></thead>
          <tbody>
            {report.activityLogs.map((log) => (
              <tr key={log._id}>
                <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>{formatDateTime(log.createdAt)}</td>
                <td>{log.actorName}</td>
                <td><span className="status-pill pill-neutral">{log.actorRole}</span></td>
                <td style={{ fontSize: 12 }}>{log.action}</td>
                <td style={{ fontSize: 13 }}>{log.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 6. STORE SETTINGS
export function AdminSettingsPage() {
  const { refreshStore } = useStore();
  const { showToast } = useToast();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/settings').then((res) => setForm(res.data.settings));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', form);
      await refreshStore();
      showToast('Store configuration saved.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div className="portal-panel">Loading store settings...</div>;

  return (
    <div style={{ maxWidth: 860 }}>
      <SeoHead title="Store Settings" />
      <h1 style={{ fontSize: 28, marginBottom: 18 }}>Store Information, Shipping &amp; WhatsApp Configuration</h1>

      <form onSubmit={handleSave} className="portal-panel">
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Store Name</label>
            <input className="form-input" value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Business WhatsApp Number (with country code, digits only)</label>
            <input className="form-input" value={form.whatsappNumber} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} placeholder="919876543210" />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Top Announcement Bar Text</label>
          <input className="form-input" value={form.announcementText} onChange={(e) => setForm({ ...form, announcementText: e.target.value })} />
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Support Email</label>
            <input className="form-input" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Support Phone</label>
            <input className="form-input" value={form.supportPhone} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Atelier / Store Address</label>
          <input className="form-input" value={form.storeAddress} onChange={(e) => setForm({ ...form, storeAddress: e.target.value })} />
        </div>

        <div className="form-grid-3">
          <div className="form-group">
            <label className="form-label">Flat Shipping Charge (₹)</label>
            <input type="number" className="form-input" value={form.shippingCharge} onChange={(e) => setForm({ ...form, shippingCharge: Number(e.target.value) })} />
          </div>
          <div className="form-group">
            <label className="form-label">Free Shipping Above (₹)</label>
            <input type="number" className="form-input" value={form.freeShippingThreshold} onChange={(e) => setForm({ ...form, freeShippingThreshold: Number(e.target.value) })} />
          </div>
          <div className="form-group">
            <label className="form-label">Tax / GST Rate (%)</label>
            <input type="number" className="form-input" value={form.taxRatePercent} onChange={(e) => setForm({ ...form, taxRatePercent: Number(e.target.value) })} />
          </div>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18, fontSize: 13 }}>
          <input type="checkbox" checked={form.allowGuestCheckout} onChange={(e) => setForm({ ...form, allowGuestCheckout: e.target.checked })} />
          Allow Guest Cash on Delivery Checkout
        </label>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save Store Settings'}
        </button>
      </form>
    </div>
  );
}
