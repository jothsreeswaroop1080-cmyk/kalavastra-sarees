import { useEffect, useState } from 'react';
import { Check, X, Plus, Archive, Upload, Trash2 } from 'lucide-react';
import { api, getMediaUrl } from '../../services/api.js';
import { useStore } from '../../context/StoreContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime, formatINR, getStatusPillClass, humanizeApprovalStatus } from '../../utils/format.js';
import { SeoHead } from '../../components/common/SeoHead.jsx';

// 1. PRODUCT APPROVAL QUEUE
export function AdminApprovalsPage() {
  const { showToast } = useToast();
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rejectId, setRejectId] = useState('');
  const [rejectReason, setRejectReason] = useState('');

  const loadQueue = () => {
    setLoading(true);
    api
      .get('/admin/products', { params: { approvalStatus: 'pending_approval' } })
      .then((res) => setQueue(res.data.products || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const handleApprove = async (id, publishImmediately) => {
    try {
      const { data } = await api.post(`/admin/products/${id}/approve`, { publishImmediately });
      showToast(data.message, 'success');
      loadQueue();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post(`/admin/products/${rejectId}/reject`, { reason: rejectReason });
      showToast(data.message, 'success');
      setRejectId('');
      setRejectReason('');
      loadQueue();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <SeoHead title="Product Approval Queue" />
      <h1 style={{ fontSize: 28, marginBottom: 6 }}>Product Approval Queue</h1>
      <p style={{ fontSize: 13, color: 'var(--ink-500)', marginTop: 0, marginBottom: 20 }}>
        Examine saree details, pricing, and imagery submitted by Product Uploaders before publishing to the storefront.
      </p>

      {loading ? (
        <div className="portal-panel">Loading pending submissions...</div>
      ) : queue.length === 0 ? (
        <div className="portal-panel" style={{ textAlign: 'center', padding: 48 }}>
          <h3>Approval Queue Is Clear</h3>
          <p style={{ color: 'var(--ink-500)' }}>All uploader submissions have been reviewed.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {queue.map((prod) => (
            <div key={prod._id} className="portal-panel" style={{ marginBottom: 0 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 20 }}>
                <div>
                  <img
                    src={getMediaUrl(prod.images?.[0]?.url)}
                    alt={prod.name}
                    style={{ width: 140, height: 180, objectFit: 'cover', border: '1px solid var(--border-subtle)' }}
                  />
                  {prod.images?.length > 1 && (
                    <div style={{ fontSize: 11, color: 'var(--ink-500)', marginTop: 4 }}>
                      +{prod.images.length - 1} additional photo(s)
                    </div>
                  )}
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <span className="status-pill pill-warning">Pending Approval</span>
                      <h2 style={{ fontSize: 24, marginTop: 6 }}>{prod.name}</h2>
                      <div style={{ fontSize: 12, color: 'var(--ink-500)' }}>
                        SKU: <strong>{prod.sku}</strong> · Category: <strong>{prod.category?.name}</strong> · Submitted by{' '}
                        <strong>{prod.submittedBy?.name || 'Uploader'}</strong> ({formatDateTime(prod.updatedAt)})
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 20, fontWeight: 700 }}>{formatINR(prod.sellingPrice)}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-500)' }}>
                        MRP {formatINR(prod.originalPrice)} ({prod.discountPercent}% off) · Stock: {prod.stock}
                      </div>
                    </div>
                  </div>

                  <p style={{ fontSize: 13, color: 'var(--ink-700)', margin: '12px 0' }}>{prod.description}</p>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 12, color: 'var(--ink-700)', background: '#f8f6f2', padding: 10, marginBottom: 14 }}>
                    <span><strong>Fabric:</strong> {prod.fabric}</span>
                    <span><strong>Colour:</strong> {prod.color}</span>
                    <span><strong>Occasion:</strong> {prod.occasion}</span>
                    {prod.design && <span><strong>Design:</strong> {prod.design}</span>}
                    <span><strong>Blouse:</strong> {prod.blousePiece}</span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => handleApprove(prod._id, true)}>
                      <Check size={14} /> Approve &amp; Publish Live
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleApprove(prod._id, false)}>
                      Approve (Unpublished)
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ color: 'var(--danger-text)', borderColor: 'var(--danger-text)' }}
                      onClick={() => {
                        setRejectId(prod._id);
                        setRejectReason('');
                      }}
                    >
                      <X size={14} /> Reject With Feedback
                    </button>
                  </div>

                  {rejectId === prod._id && (
                    <form onSubmit={handleReject} style={{ marginTop: 14, padding: 14, background: 'var(--danger-bg)' }}>
                      <label className="form-label" style={{ color: 'var(--danger-text)' }}>
                        Rejection Comment for Uploader *
                      </label>
                      <textarea
                        required
                        className="form-textarea"
                        placeholder="Explain what needs correction (e.g., missing close-up pallu image, pricing discrepancy)..."
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                      />
                      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                        <button type="submit" className="btn btn-primary btn-sm">Confirm Rejection</button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRejectId('')}>Cancel</button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 2. ADMIN PRODUCT MANAGEMENT
const BLANK_PROD = {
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
  stock: 10,
  description: '',
  isFeatured: false,
  isNewArrival: true,
  isBestSeller: false,
  isPublished: true,
  images: [],
};

export function AdminProductsPage() {
  const { categories } = useStore();
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(BLANK_PROD);

  const load = () => {
    api
      .get('/admin/products', { params: { search: search || undefined, archived: 'all' } })
      .then((res) => setProducts(res.data.products || []));
  };

  useEffect(() => {
    load();
  }, []);

  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name,
      sku: p.sku,
      category: p.category?._id || p.category || '',
      subcategory: p.subcategory || '',
      originalPrice: p.originalPrice,
      sellingPrice: p.sellingPrice,
      fabric: p.fabric,
      color: p.color,
      design: p.design || '',
      occasion: p.occasion,
      stock: p.stock,
      description: p.description,
      isFeatured: p.isFeatured,
      isNewArrival: p.isNewArrival,
      isBestSeller: p.isBestSeller,
      isPublished: p.isPublished,
      images: p.images || [],
    });
    setShowForm(true);
  };

  const handleUpload = async (e) => {
    const files = e.target.files;
    if (!files?.length) return;
    const fd = new FormData();
    for (const f of files) fd.append('images', f);
    try {
      const { data } = await api.post('/admin/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, images: [...prev.images, ...data.images] }));
      showToast(data.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/admin/products/${editingId}`, form);
        showToast('Product updated.', 'success');
      } else {
        const { data } = await api.post('/admin/products', form);
        showToast(data.message || 'Product created.', 'success');
      }
      setShowForm(false);
      setEditingId(null);
      setForm(BLANK_PROD);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const togglePublish = async (p) => {
    try {
      await api.put(`/admin/products/${p._id}`, { isPublished: !p.isPublished });
      showToast(p.isPublished ? 'Unpublished from storefront.' : 'Published to storefront.', 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleArchive = async (p) => {
    try {
      const { data } = await api.delete(`/admin/products/${p._id}`);
      showToast(data.message, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <SeoHead title="Manage Products" />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ fontSize: 28 }}>Products Management</h1>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            setEditingId(null);
            setForm(BLANK_PROD);
            setShowForm((v) => !v);
          }}
        >
          <Plus size={15} /> {showForm ? 'Close Form' : 'Add Product'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="portal-panel">
          <h2 className="portal-panel__title" style={{ marginBottom: 14 }}>
            {editingId ? 'Edit Saree Product' : 'Create New Saree Product'}
          </h2>
          <div className="form-grid-3">
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input required className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">SKU (Auto-Assigned)</label>
              <input
                readOnly
                className="form-input"
                style={{ backgroundColor: '#f3f0eb', color: 'var(--ink-500)', cursor: 'not-allowed' }}
                value={form.sku}
                placeholder="Auto-generated uniquely on save"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select required className="form-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid-3">
            <div className="form-group">
              <label className="form-label">Original Price (₹) *</label>
              <input type="number" required className="form-input" value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Selling Price (₹) *</label>
              <input type="number" required className="form-input" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Stock *</label>
              <input type="number" required className="form-input" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
            </div>
          </div>

          <div className="form-grid-3">
            <div className="form-group">
              <label className="form-label">Fabric *</label>
              <input required className="form-input" value={form.fabric} onChange={(e) => setForm({ ...form, fabric: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Colour *</label>
              <input required className="form-input" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Occasion *</label>
              <input required className="form-input" value={form.occasion} onChange={(e) => setForm({ ...form, occasion: e.target.value })} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description *</label>
            <textarea required minLength={15} className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 14, fontSize: 13 }}>
            <label><input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} /> Published</label>
            <label><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} /> Featured</label>
            <label><input type="checkbox" checked={form.isNewArrival} onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })} /> New Arrival</label>
            <label><input type="checkbox" checked={form.isBestSeller} onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })} /> Best Seller</label>
            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={13} /> Upload Images
              <input type="file" multiple accept="image/*" hidden onChange={handleUpload} />
            </label>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button type="submit" className="btn btn-primary btn-sm">
              {editingId ? 'Save Changes' : 'Create Product'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="portal-panel" style={{ padding: 14 }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          style={{ display: 'flex', gap: 8 }}
        >
          <input className="form-input" style={{ maxWidth: 300 }} placeholder="Search by name, SKU, fabric..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="submit" className="btn btn-outline btn-sm">Search</button>
        </form>
      </div>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Saree</th>
              <th>SKU</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Approval</th>
              <th>Visibility</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id} style={{ opacity: p.isArchived ? 0.55 : 1 }}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img src={getMediaUrl(p.images?.[0]?.url)} alt={p.name} style={{ width: 38, height: 48, objectFit: 'cover' }} />
                    <div>
                      <strong>{p.name}</strong>
                      <div style={{ fontSize: 11, color: 'var(--ink-500)' }}>{p.fabric} · {p.color}</div>
                    </div>
                  </div>
                </td>
                <td>{p.sku}</td>
                <td>{p.category?.name || '—'}</td>
                <td>{formatINR(p.sellingPrice)}</td>
                <td>
                  <span className={`status-pill ${p.stock === 0 ? 'pill-danger' : p.stock <= p.lowStockThreshold ? 'pill-warning' : 'pill-success'}`}>
                    {p.stock}
                  </span>
                </td>
                <td><span className={getStatusPillClass(p.approvalStatus)}>{humanizeApprovalStatus(p.approvalStatus)}</span></td>
                <td>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => togglePublish(p)} disabled={p.approvalStatus !== 'approved'}>
                    {p.isPublished ? 'Published' : 'Hidden'}
                  </button>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(p)}>Edit</button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleArchive(p)} title="Archive/Restore">
                      <Archive size={14} />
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

// 3. CATEGORIES & SUBCATEGORIES
export function AdminCategoriesPage() {
  const { refreshStore } = useStore();
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', subcategories: '', displayOrder: 0 });

  const load = () => {
    api.get('/storefront/categories', { params: { all: 'true' } }).then((res) => setCategories(res.data.categories || []));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/categories', {
        name: form.name,
        description: form.description,
        displayOrder: Number(form.displayOrder) || 0,
        subcategories: form.subcategories
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      showToast('Category added.', 'success');
      setForm({ name: '', description: '', subcategories: '', displayOrder: 0 });
      load();
      refreshStore();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/categories/${id}`);
      showToast('Category deleted.');
      load();
      refreshStore();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <SeoHead title="Manage Categories" />
      <h1 style={{ fontSize: 28, marginBottom: 18 }}>Saree Categories &amp; Subcategories</h1>

      <form onSubmit={handleCreate} className="portal-panel">
        <h2 className="portal-panel__title" style={{ marginBottom: 14 }}>Create New Category</h2>
        <div className="form-grid-3">
          <div className="form-group">
            <label className="form-label">Category Name *</label>
            <input required className="form-input" placeholder="e.g., Organza Sarees" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Subcategories (comma-separated)</label>
            <input className="form-input" placeholder="Handpainted, Floral Zari" value={form.subcategories} onChange={(e) => setForm({ ...form, subcategories: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Display Order</label>
            <input type="number" className="form-input" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Description</label>
          <input className="form-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <button type="submit" className="btn btn-primary btn-sm">Add Category</button>
      </form>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Slug</th>
              <th>Subcategories</th>
              <th>Active Products</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((cat) => (
              <tr key={cat._id}>
                <td><strong>{cat.name}</strong></td>
                <td>{cat.slug}</td>
                <td>{(cat.subcategories || []).map((s) => s.name).join(', ') || '—'}</td>
                <td>{cat.productCount || 0}</td>
                <td>
                  <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger-text)' }} onClick={() => handleDelete(cat._id)}>
                    <Trash2 size={14} /> Delete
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

// 4. INVENTORY & STOCK MOVEMENT HISTORY
export function AdminInventoryPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [history, setHistory] = useState([]);
  const [stockEdits, setStockEdits] = useState({});

  const load = () => {
    Promise.all([api.get('/admin/products'), api.get('/admin/inventory/history')]).then(([pRes, hRes]) => {
      const list = pRes.data.products || [];
      setProducts(list);
      setHistory(hRes.data.history || []);
      const edits = {};
      list.forEach((p) => {
        edits[p._id] = p.stock;
      });
      setStockEdits(edits);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const saveStock = async (prod) => {
    try {
      await api.put(`/admin/inventory/${prod._id}`, {
        stock: Number(stockEdits[prod._id]),
        note: 'Admin inventory adjustment',
      });
      showToast(`Updated stock for ${prod.sku}.`, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <SeoHead title="Inventory Management" />
      <h1 style={{ fontSize: 28, marginBottom: 18 }}>Inventory &amp; Stock Ledger</h1>

      <div className="portal-panel">
        <h2 className="portal-panel__title" style={{ marginBottom: 14 }}>Stock Levels</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Saree</th>
                <th>SKU</th>
                <th>Status</th>
                <th>Current Stock</th>
                <th>Update</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p._id}>
                  <td><strong>{p.name}</strong></td>
                  <td>{p.sku}</td>
                  <td>
                    {p.stock === 0 ? (
                      <span className="status-pill pill-danger">Out of Stock</span>
                    ) : p.stock <= p.lowStockThreshold ? (
                      <span className="status-pill pill-warning">Low Stock (≤{p.lowStockThreshold})</span>
                    ) : (
                      <span className="status-pill pill-success">Healthy</span>
                    )}
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      className="form-input"
                      style={{ width: 90 }}
                      value={stockEdits[p._id] ?? p.stock}
                      onChange={(e) => setStockEdits({ ...stockEdits, [p._id]: e.target.value })}
                    />
                  </td>
                  <td>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => saveStock(p)}>
                      Save Stock
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="portal-panel">
        <h2 className="portal-panel__title" style={{ marginBottom: 14 }}>Stock Movement Audit Trail</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Product</th>
                <th>Change</th>
                <th>New Stock</th>
                <th>Reason</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {history.map((row) => (
                <tr key={row._id}>
                  <td>{formatDateTime(row.createdAt)}</td>
                  <td>{row.product?.name || '—'} ({row.product?.sku})</td>
                  <td style={{ fontWeight: 700, color: row.change >= 0 ? 'var(--success-text)' : 'var(--danger-text)' }}>
                    {row.change >= 0 ? `+${row.change}` : row.change}
                  </td>
                  <td>{row.newStock}</td>
                  <td>{row.reason.replace(/_/g, ' ')}</td>
                  <td>{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
