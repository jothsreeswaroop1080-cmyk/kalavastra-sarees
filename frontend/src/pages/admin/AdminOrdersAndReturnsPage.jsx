import { useEffect, useState } from 'react';
import { Download, Printer, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate, formatDateTime, formatINR, getStatusPillClass } from '../../utils/format.js';
import { SeoHead } from '../../components/common/SeoHead.jsx';

const ORDER_STATUSES = [
  'Placed',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancellation Requested',
  'Cancelled',
  'Return Requested',
  'Returned',
];

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [editState, setEditState] = useState({
    orderStatus: '',
    paymentStatus: '',
    courierName: '',
    trackingNumber: '',
    estimatedDeliveryDate: '',
    note: '',
  });

  const load = () => {
    api
      .get('/admin/orders', {
        params: {
          status: statusFilter || undefined,
          search: search || undefined,
        },
      })
      .then((res) => setOrders(res.data.orders || []));
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const selectOrder = (ord) => {
    setSelectedOrder(ord);
    setEditState({
      orderStatus: ord.orderStatus,
      paymentStatus: ord.paymentStatus,
      courierName: ord.courierName || '',
      trackingNumber: ord.trackingNumber || '',
      estimatedDeliveryDate: ord.estimatedDeliveryDate ? ord.estimatedDeliveryDate.slice(0, 10) : '',
      note: '',
    });
  };

  const handleSaveOrder = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put(`/admin/orders/${selectedOrder._id}`, editState);
      showToast(data.message, 'success');
      setSelectedOrder(data.order);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/admin/reports/export', {
        params: { type: 'orders' },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'kalavastra-orders-report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <SeoHead title="Manage COD Orders" />
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ fontSize: 28 }}>Orders &amp; COD Collection Management</h1>
        <button type="button" className="btn btn-outline btn-sm" onClick={handleExportCsv}>
          <Download size={14} /> Export Orders CSV
        </button>
      </div>

      <div className="portal-panel no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' }}>
        <select className="form-select" style={{ width: 220 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Order Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          style={{ display: 'flex', gap: 8 }}
        >
          <input className="form-input" style={{ width: 250 }} placeholder="Search order #, customer, phone..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="submit" className="btn btn-outline btn-sm">Filter</button>
        </form>
      </div>

      {selectedOrder && (
        <div className="portal-panel" style={{ borderColor: 'var(--maroon-800)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h2 style={{ fontSize: 24 }}>Order {selectedOrder.orderNumber}</h2>
              <div style={{ fontSize: 12, color: 'var(--ink-500)' }}>
                Placed {formatDateTime(selectedOrder.createdAt)} · Customer: {selectedOrder.shippingAddress.fullName} ({selectedOrder.shippingAddress.phone})
              </div>
            </div>
            <div className="no-print" style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>
                <Printer size={14} /> Print Invoice
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedOrder(null)}>Close</button>
            </div>
          </div>

          <div className="portal-two-col">
            <div>
              <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Items &amp; Address</h3>
              <div style={{ fontSize: 13, marginBottom: 12 }}>
                {selectedOrder.shippingAddress.line1}, {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} – {selectedOrder.shippingAddress.postalCode}
              </div>
              <table className="data-table">
                <thead>
                  <tr><th>Saree</th><th>Qty</th><th>Total</th></tr>
                </thead>
                <tbody>
                  {selectedOrder.items.map((item) => (
                    <tr key={item.sku}>
                      <td>{item.name} ({item.sku})</td>
                      <td>{item.quantity}</td>
                      <td><strong>{formatINR(item.lineTotal)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ marginTop: 10, fontSize: 14, fontWeight: 700 }}>
                Total Payable (COD): {formatINR(selectedOrder.totalAmount)}
              </div>
            </div>

            <form onSubmit={handleSaveOrder} className="no-print">
              <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 700, marginBottom: 10 }}>
                Update Fulfilment &amp; COD Payment
              </h3>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Order Status</label>
                  <select className="form-select" value={editState.orderStatus} onChange={(e) => setEditState({ ...editState, orderStatus: e.target.value })}>
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">COD Payment Status</label>
                  <select className="form-select" value={editState.paymentStatus} onChange={(e) => setEditState({ ...editState, paymentStatus: e.target.value })}>
                    <option value="Pending">Pending</option>
                    <option value="Collected">Collected (Admin Verified)</option>
                    <option value="Refunded">Refunded</option>
                    <option value="Not Applicable">Not Applicable</option>
                  </select>
                </div>
              </div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Courier Name</label>
                  <input className="form-input" placeholder="Blue Dart / Delhivery" value={editState.courierName} onChange={(e) => setEditState({ ...editState, courierName: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tracking Number</label>
                  <input className="form-input" placeholder="BD12345678IN" value={editState.trackingNumber} onChange={(e) => setEditState({ ...editState, trackingNumber: e.target.value })} />
                </div>
              </div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Estimated Delivery</label>
                  <input type="date" className="form-input" value={editState.estimatedDeliveryDate} onChange={(e) => setEditState({ ...editState, estimatedDeliveryDate: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Timeline Note</label>
                  <input className="form-input" placeholder="e.g., Dispatched from Jaipur atelier" value={editState.note} onChange={(e) => setEditState({ ...editState, note: e.target.value })} />
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-sm">
                <CheckCircle2 size={14} /> Save Order Update
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="data-table-wrap no-print">
        <table className="data-table">
          <thead>
            <tr>
              <th>Order #</th>
              <th>Date</th>
              <th>Customer</th>
              <th>Total</th>
              <th>COD Payment</th>
              <th>Order Status</th>
              <th>Courier / Tracking</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((ord) => (
              <tr key={ord._id}>
                <td><strong>{ord.orderNumber}</strong></td>
                <td>{formatDate(ord.createdAt)}</td>
                <td>
                  <div>{ord.shippingAddress.fullName}</div>
                  <div style={{ fontSize: 11, color: 'var(--ink-500)' }}>{ord.shippingAddress.city} · {ord.shippingAddress.phone}</div>
                </td>
                <td><strong>{formatINR(ord.totalAmount)}</strong></td>
                <td><span className={getStatusPillClass(ord.paymentStatus)}>{ord.paymentStatus}</span></td>
                <td><span className={getStatusPillClass(ord.orderStatus)}>{ord.orderStatus}</span></td>
                <td style={{ fontSize: 12 }}>
                  {ord.courierName ? `${ord.courierName} (${ord.trackingNumber || '—'})` : '—'}
                </td>
                <td>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => selectOrder(ord)}>
                    Manage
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

export function AdminReturnsPage() {
  const { showToast } = useToast();
  const [requests, setRequests] = useState([]);

  const load = () => {
    api.get('/admin/returns').then((res) => setRequests(res.data.requests || []));
  };

  useEffect(() => {
    load();
  }, []);

  const processReq = async (id, status, refundStatus, restock = false) => {
    try {
      const adminNote = window.prompt('Optional admin note for the customer:', '') || '';
      const { data } = await api.put(`/admin/returns/${id}`, {
        status,
        refundStatus,
        restock,
        adminNote,
      });
      showToast(data.message, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <SeoHead title="Returns & Cancellations" />
      <h1 style={{ fontSize: 28, marginBottom: 18 }}>Cancellations, Returns &amp; Exchanges</h1>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Order #</th>
              <th>Customer</th>
              <th>Type</th>
              <th>Reason &amp; Details</th>
              <th>Status</th>
              <th>Refund Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--ink-500)' }}>No cancellation or return requests.</td></tr>
            ) : (
              requests.map((r) => (
                <tr key={r._id}>
                  <td><strong>{r.order?.orderNumber || '—'}</strong></td>
                  <td>{r.user?.name}<div style={{ fontSize: 11, color: 'var(--ink-500)' }}>{r.user?.email}</div></td>
                  <td><span className="status-pill pill-neutral">{r.type}</span></td>
                  <td style={{ maxWidth: 300 }}>
                    <strong>{r.reason}</strong>
                    {r.details && <div style={{ fontSize: 12, color: 'var(--ink-500)' }}>{r.details}</div>}
                    {r.adminNote && <div style={{ fontSize: 12, color: 'var(--info-text)' }}>Note: {r.adminNote}</div>}
                  </td>
                  <td><span className={getStatusPillClass(r.status)}>{r.status}</span></td>
                  <td><span className={getStatusPillClass(r.refundStatus)}>{r.refundStatus}</span></td>
                  <td>
                    {r.status === 'Pending' ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => processReq(r._id, 'Approved', r.order?.paymentStatus === 'Collected' ? 'Processed' : 'Not Required', true)}
                        >
                          Approve &amp; Restock
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ color: 'var(--danger-text)' }}
                          onClick={() => processReq(r._id, 'Rejected', 'Not Required', false)}
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span style={{ fontSize: 12, color: 'var(--ink-500)' }}>Processed</span>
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
