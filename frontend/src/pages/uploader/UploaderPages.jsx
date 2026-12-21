import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PlusCircle, Upload, AlertTriangle, CheckCircle2, Edit3, Trash2 } from 'lucide-react';
import { api, getMediaUrl } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime, formatINR, getStatusPillClass, humanizeApprovalStatus } from '../../utils/format.js';
import { SeoHead } from '../../components/common/SeoHead.jsx';

const STUDIO_LIBRARY_IMAGES = [
  { label: 'Banarasi Crimson', url: '/images/sarees/banarasi-crimson.jpg' },
  { label: 'Kanjivaram Gold', url: '/images/sarees/kanjivaram-mustard.jpg' },
  { label: 'Emerald Kanjivaram', url: '/images/sarees/kanjivaram-emerald-flatlay.jpg' },
  { label: 'Ivory Tussar Silk', url: '/images/sarees/silk-ivory-tussar.jpg' },
  { label: 'Sage Chanderi Cotton', url: '/images/sarees/cotton-sage-chanderi.jpg' },
  { label: 'Peacock Blue Silk', url: '/images/sarees/traditional-peacock-blue.jpg' },
  { label: 'Dusty Rose Silk', url: '/images/sarees/designer-dusty-rose.jpg' },
];

export function UploaderDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/uploader/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="portal-panel">Loading uploader dashboard...</div>;
  if (!data) return <div className="portal-panel">Unable to load uploader statistics.</div>;

  return (
    <div>
      <SeoHead title="Product Uploader Dashboard" />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 28 }}>Catalogue Submission Dashboard</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--ink-500)' }}>
            Submit saree listings for Admin review and track approval feedback.
          </p>
        </div>
        <Link to="/uploader/products/new" className="btn btn-primary btn-sm">
          <PlusCircle size={15} /> Add New Saree Listing
        </Link>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-card__label">Total Submissions</div>
          <div className="kpi-card__value">{data.stats.total}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__label">Pending Approval</div>
          <div className="kpi-card__value" style={{ color: 'var(--warning-text)' }}>{data.stats.pending_approval}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__label">Approved Listings</div>
          <div className="kpi-card__value" style={{ color: 'var(--success-text)' }}>{data.stats.approved}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__label">Rejected (Needs Edit)</div>
          <div className="kpi-card__value" style={{ color: 'var(--danger-text)' }}>{data.stats.rejected}</div>
        </div>
      </div>

      <div className="portal-panel">
        <div className="portal-panel__header">
          <h2 className="portal-panel__title">Assigned Uploader Permissions</h2>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 13 }}>
          <span className="status-pill pill-success">Create &amp; Save Drafts: Allowed</span>
          <span className="status-pill pill-success">Upload Product Images: Allowed</span>
          <span className="status-pill pill-info">
            Set Initial Stock: {data.permissions?.canSetStock !== false ? 'Authorized' : 'Restricted'}
          </span>
          <span className="status-pill pill-warning">
            Direct Storefront Publish: {data.permissions?.canPublishDirectly ? 'Enabled' : 'Requires Admin Approval'}
          </span>
          <span className="status-pill pill-danger">Customer &amp; Admin Settings Access: Blocked</span>
        </div>
      </div>

      <div className="portal-two-col">
        <div className="portal-panel">
          <div className="portal-panel__header">
            <h2 className="portal-panel__title">Recent Saree Submissions</h2>
            <Link to="/uploader/products" style={{ fontSize: 12, color: 'var(--maroon-800)', fontWeight: 600 }}>
              View All
            </Link>
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Saree</th>
                  <th>SKU</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.recentSubmissions.map((prod) => (
                  <tr key={prod._id}>
                    <td>
                      <strong>{prod.name}</strong>
                      {prod.approvalStatus === 'rejected' && prod.rejectionReason && (
                        <div style={{ fontSize: 12, color: 'var(--danger-text)', marginTop: 4 }}>
                          Feedback: {prod.rejectionReason}
                        </div>
                      )}
                    </td>
                    <td>{prod.sku}</td>
                    <td>{formatINR(prod.sellingPrice)}</td>
                    <td>
                      <span className={getStatusPillClass(prod.approvalStatus)}>
                        {humanizeApprovalStatus(prod.approvalStatus)}
                      </span>
                    </td>
                    <td>
                      {prod.approvalStatus !== 'approved' ? (
                        <Link to={`/uploader/products/${prod._id}/edit`} className="btn btn-outline btn-sm">
                          <Edit3 size={13} /> {prod.approvalStatus === 'rejected' ? 'Fix & Resubmit' : 'Edit'}
                        </Link>
                      ) : (
                        <span style={{ fontSize: 12, color: 'var(--ink-500)' }}>Approved</span>
                      )}
                    </td>
                  </tr>
                ))}
                {data.recentSubmissions.length === 0 && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--ink-500)' }}>No submissions yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="portal-panel">
          <div className="portal-panel__header">
            <h2 className="portal-panel__title">Recent Activity Log</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {data.recentActivity.map((log) => (
              <div key={log._id} style={{ fontSize: 13, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 8 }}>
                <div>{log.summary}</div>
                <div style={{ fontSize: 11, color: 'var(--ink-500)' }}>{formatDateTime(log.createdAt)}</div>
              </div>
            ))}
            {data.recentActivity.length === 0 && (
              <div style={{ fontSize: 13, color: 'var(--ink-500)' }}>Activity records will appear here.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function UploaderProductsPage() {
  const [products, setProducts] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/uploader/products', { params: { status: statusFilter || undefined, search: search || undefined } })
      .then((res) => setProducts(res.data.products || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  return (
    <div>
      <SeoHead title="My Saree Submissions" />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ fontSize: 28 }}>My Product Submissions</h1>
        <Link to="/uploader/products/new" className="btn btn-primary btn-sm">
          <PlusCircle size={15} /> Add New Saree
        </Link>
      </div>

      <div className="portal-panel" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {[
            ['', 'All'],
            ['draft', 'Drafts'],
            ['pending_approval', 'Pending Approval'],
            ['approved', 'Approved'],
            ['rejected', 'Rejected'],
          ].map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={`btn btn-sm ${statusFilter === val ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setStatusFilter(val)}
            >
              {label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          style={{ display: 'flex', gap: 8 }}
        >
          <input
            className="form-input"
            style={{ width: 220 }}
            placeholder="Search name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn btn-outline btn-sm">Search</button>
        </form>
      </div>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Category</th>
              <th>Pricing</th>
              <th>Stock</th>
              <th>Approval Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center' }}>Loading submissions...</td></tr>
            ) : products.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--ink-500)' }}>No submissions found.</td></tr>
            ) : (
              products.map((prod) => (
                <tr key={prod._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img
                        src={getMediaUrl(prod.images?.[0]?.url)}
                        alt={prod.name}
                        style={{ width: 42, height: 54, objectFit: 'cover', border: '1px solid var(--border-subtle)' }}
                      />
                      <div>
                        <strong>{prod.name}</strong>
                        <div style={{ fontSize: 12, color: 'var(--ink-500)' }}>{prod.fabric} · {prod.color}</div>
                        {prod.approvalStatus === 'rejected' && prod.rejectionReason && (
                          <div style={{ marginTop: 4, padding: '6px 8px', background: 'var(--danger-bg)', color: 'var(--danger-text)', fontSize: 12 }}>
                            <strong>Admin Feedback:</strong> {prod.rejectionReason}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>{prod.sku}</td>
                  <td>{prod.category?.name || '—'}</td>
                  <td>
                    <strong>{formatINR(prod.sellingPrice)}</strong>
                    <div style={{ fontSize: 11, color: 'var(--ink-500)' }}>MRP {formatINR(prod.originalPrice)}</div>
                  </td>
                  <td>{prod.stock}</td>
                  <td>
                    <span className={getStatusPillClass(prod.approvalStatus)}>
                      {humanizeApprovalStatus(prod.approvalStatus)}
                    </span>
                  </td>
                  <td>
                    {prod.approvalStatus !== 'approved' ? (
                      <Link to={`/uploader/products/${prod._id}/edit`} className="btn btn-secondary btn-sm">
                        {prod.approvalStatus === 'rejected' ? 'Correct & Resubmit' : 'Edit'}
                      </Link>
                    ) : (
                      <span style={{ fontSize: 12, color: 'var(--success-text)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <CheckCircle2 size={14} /> Published
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function UploaderProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { categories } = useStore();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  const [form, setForm] = useState({
    name: '',
    sku: '',
    category: '',
    subcategory: '',
    originalPrice: '',
    sellingPrice: '',
    fabric: '',
    color: '',
    design: '',
    occasion: 'Wedding',
    sareeLength: '5.5 meters (plus 0.8 meters unstitched blouse piece)',
    blousePiece: 'Included (0.8m matching unstitched silk blouse)',
    careInstructions: 'Dry clean only. Store wrapped in breathable muslin cloth.',
    stock: 5,
    shortDescription: '',
    description: '',
    images: [],
  });

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/uploader/products/${id}`)
      .then((res) => {
        const p = res.data.product;
        setRejectionReason(p.rejectionReason || '');
        setForm({
          name: p.name || '',
          sku: p.sku || '',
          category: p.category?._id || p.category || '',
          subcategory: p.subcategory || '',
          originalPrice: p.originalPrice || '',
          sellingPrice: p.sellingPrice || '',
          fabric: p.fabric || '',
          color: p.color || '',
          design: p.design || '',
          occasion: p.occasion || 'Wedding',
          sareeLength: p.sareeLength || '',
          blousePiece: p.blousePiece || '',
          careInstructions: p.careInstructions || '',
          stock: p.stock ?? 0,
          shortDescription: p.shortDescription || '',
          description: p.description || '',
          images: p.images || [],
        });
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const fd = new FormData();
    for (const file of files) fd.append('images', file);
    setUploading(true);
    try {
      const { data } = await api.post('/uploader/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, images: [...prev.images, ...data.images] }));
      showToast(data.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const addLibraryImage = (url, label) => {
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, { url, alt: label, isPrimary: prev.images.length === 0 }],
    }));
  };

  const removeImage = (idx) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (submitAction) => {
    setSaving(true);
    try {
      const payload = { ...form, submitAction };
      if (isEdit) {
        const { data } = await api.put(`/uploader/products/${id}`, payload);
        showToast(data.message, 'success');
      } else {
        const { data } = await api.post('/uploader/products', payload);
        showToast(data.message, 'success');
      }
      navigate('/uploader/products');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="portal-panel">Loading submission...</div>;

  return (
    <div style={{ maxWidth: 940 }}>
      <SeoHead title={isEdit ? 'Edit Saree Submission' : 'New Saree Submission'} />
      <h1 style={{ fontSize: 28, marginBottom: 16 }}>
        {isEdit ? 'Edit & Resubmit Saree Listing' : 'Add New Saree Listing'}
      </h1>

      {rejectionReason && (
        <div
          style={{
            background: 'var(--danger-bg)',
            border: '1px solid var(--danger-text)',
            color: 'var(--danger-text)',
            padding: 16,
            marginBottom: 20,
            display: 'flex',
            gap: 10,
            alignItems: 'flex-start',
          }}
        >
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Admin Rejection Comment:</strong>
            <div>{rejectionReason}</div>
          </div>
        </div>
      )}

      <div className="portal-panel">
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Product Name *</label>
            <input required className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Kashi Crimson Katan Banarasi Silk Saree" />
          </div>
          <div className="form-group">
            <label className="form-label">SKU Code (Auto-Assigned)</label>
            <input
              readOnly
              className="form-input"
              style={{ backgroundColor: '#f3f0eb', color: 'var(--ink-500)', cursor: 'not-allowed' }}
              value={form.sku}
              placeholder="Auto-generated uniquely on save"
            />
          </div>
        </div>

        <div className="form-grid-3">
          <div className="form-group">
            <label className="form-label">Category *</label>
            <select required className="form-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Subcategory</label>
            <input className="form-input" value={form.subcategory} onChange={(e) => setForm({ ...form, subcategory: e.target.value })} placeholder="Katan Silk / Korvai" />
          </div>
          <div className="form-group">
            <label className="form-label">Occasion *</label>
            <input required className="form-input" value={form.occasion} onChange={(e) => setForm({ ...form, occasion: e.target.value })} placeholder="Wedding, Festive, Reception" />
          </div>
        </div>

        <div className="form-grid-3">
          <div className="form-group">
            <label className="form-label">Original MRP (₹) *</label>
            <input type="number" required min="100" className="form-input" value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Selling Price (₹) *</label>
            <input type="number" required min="100" className="form-input" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Initial Stock Qty {user?.permissions?.canSetStock === false ? '(Restricted)' : ''}</label>
            <input
              type="number"
              min="0"
              disabled={user?.permissions?.canSetStock === false}
              className="form-input"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
            />
          </div>
        </div>

        <div className="form-grid-3">
          <div className="form-group">
            <label className="form-label">Fabric *</label>
            <input required className="form-input" value={form.fabric} onChange={(e) => setForm({ ...form, fabric: e.target.value })} placeholder="Pure Katan Silk" />
          </div>
          <div className="form-group">
            <label className="form-label">Colour *</label>
            <input required className="form-input" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} placeholder="Deep Maroon" />
          </div>
          <div className="form-group">
            <label className="form-label">Weave / Design</label>
            <input className="form-input" value={form.design} onChange={(e) => setForm({ ...form, design: e.target.value })} placeholder="Kadwa Floral Zari" />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Saree Length</label>
            <input className="form-input" value={form.sareeLength} onChange={(e) => setForm({ ...form, sareeLength: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Blouse Piece Details</label>
            <input className="form-input" value={form.blousePiece} onChange={(e) => setForm({ ...form, blousePiece: e.target.value })} />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Care Instructions</label>
          <input className="form-input" value={form.careInstructions} onChange={(e) => setForm({ ...form, careInstructions: e.target.value })} />
        </div>

        <div className="form-group">
          <label className="form-label">Detailed Saree Description *</label>
          <textarea required minLength={15} className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>

        {/* Multi-Image Upload */}
        <div className="form-group">
          <label className="form-label">Saree Photographs (Upload Files or Select Studio Asset)</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 12 }}>
            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload JPEG/PNG/WebP'}
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" hidden onChange={handleFileUpload} />
            </label>
            <select
              className="form-select"
              style={{ width: 240 }}
              defaultValue=""
              onChange={(e) => {
                const chosen = STUDIO_LIBRARY_IMAGES.find((s) => s.url === e.target.value);
                if (chosen) addLibraryImage(chosen.url, chosen.label);
                e.target.value = '';
              }}
            >
              <option value="">+ Add from Studio Library...</option>
              {STUDIO_LIBRARY_IMAGES.map((img) => (
                <option key={img.url} value={img.url}>{img.label}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            {form.images.map((img, idx) => (
              <div key={idx} style={{ position: 'relative', width: 92, border: '1px solid var(--border-subtle)', padding: 4, background: '#fff' }}>
                <img src={getMediaUrl(img.url)} alt={img.alt || 'Saree'} style={{ width: '100%', height: 108, objectFit: 'cover' }} />
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  style={{ position: 'absolute', top: 2, right: 2, background: '#fff', border: '1px solid #ccc', cursor: 'pointer', padding: 2 }}
                  aria-label="Remove image"
                >
                  <Trash2 size={12} color="var(--danger-text)" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={() => handleSave('submit')}>
            {saving ? 'Submitting...' : 'Submit for Admin Approval'}
          </button>
          <button type="button" className="btn btn-outline" disabled={saving} onClick={() => handleSave('draft')}>
            Save as Draft
          </button>
          <Link to="/uploader/products" className="btn btn-ghost">Cancel</Link>
        </div>
      </div>
    </div>
  );
}
