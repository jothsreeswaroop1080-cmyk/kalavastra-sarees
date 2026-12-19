import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import { AlertTriangle, ClipboardCheck, ArrowRight } from 'lucide-react';
import { api } from '../../services/api.js';
import { formatDate, formatINR, getStatusPillClass } from '../../utils/format.js';
import { SeoHead } from '../../components/common/SeoHead.jsx';

export function AdminDashboardPage() {
  const [range, setRange] = useState('30d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/admin/dashboard', { params: { range } })
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [range]);

  if (loading && !data) {
    return <div className="portal-panel">Loading live store analytics...</div>;
  }
  if (!data) {
    return <div className="portal-panel">Unable to load dashboard statistics.</div>;
  }

  const { kpis, charts, lowStockProducts, recentOrders, topProducts } = data;

  return (
    <div>
      <SeoHead title="Admin Dashboard Overview" />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 28 }}>Business Overview</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--ink-500)' }}>
            Live metrics queried from MongoDB (Cash on Delivery operations)
          </p>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          {[
            ['7d', 'Last 7 Days'],
            ['30d', 'Last 30 Days'],
            ['90d', '90 Days'],
            ['all', 'All Time'],
          ].map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={`btn btn-sm ${range === val ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setRange(val)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Action Alerts */}
      {kpis.pendingApprovals > 0 && (
        <div
          style={{
            background: 'var(--warning-bg)',
            border: '1px solid #d9b060',
            padding: '12px 16px',
            marginBottom: 18,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            fontSize: 13,
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--warning-text)', fontWeight: 600 }}>
            <ClipboardCheck size={16} />
            {kpis.pendingApprovals} saree submission(s) from Product Uploaders await your approval.
          </span>
          <Link to="/admin/approvals" className="btn btn-primary btn-sm">
            Review Queue <ArrowRight size={14} />
          </Link>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-card__label">Total Sales ({range})</div>
          <div className="kpi-card__value">{formatINR(kpis.totalRevenue)}</div>
          <div className="kpi-card__sub">
            COD Collected: {formatINR(kpis.codCollected)} · Pending: {formatINR(kpis.codPending)}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__label">Total Orders ({range})</div>
          <div className="kpi-card__value">{kpis.totalOrders}</div>
          <div className="kpi-card__sub">
            Pending: {kpis.pendingOrders} · Delivered: {kpis.completedOrders} · Cancelled: {kpis.cancelledOrders}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__label">Registered Customers</div>
          <div className="kpi-card__value">{kpis.totalCustomers}</div>
          <div className="kpi-card__sub">Open Support Inquiries: {kpis.openInquiries}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__label">Active Catalogue</div>
          <div className="kpi-card__value">{kpis.totalProducts}</div>
          <div className="kpi-card__sub">
            Pending Approvals: {kpis.pendingApprovals} · Open Returns: {kpis.openReturns}
          </div>
        </div>
      </div>

      {/* Live Recharts Visualizations */}
      <div className="portal-two-col">
        <div className="portal-panel">
          <div className="portal-panel__header">
            <h2 className="portal-panel__title">Sales Trend (₹)</h2>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <AreaChart data={charts.salesTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ece6dc" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatINR(val)} />
                <Area type="monotone" dataKey="sales" stroke="#6b1d2f" fill="#f6e8eb" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="portal-panel">
          <div className="portal-panel__header">
            <h2 className="portal-panel__title">Orders by Status</h2>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={charts.orderStatusDistribution} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#ece6dc" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="status" width={110} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#b08840" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Orders & Low Stock Alerts */}
      <div className="portal-two-col">
        <div className="portal-panel">
          <div className="portal-panel__header">
            <h2 className="portal-panel__title">Recent COD Orders</h2>
            <Link to="/admin/orders" style={{ fontSize: 12, color: 'var(--maroon-800)', fontWeight: 600 }}>
              Manage All Orders
            </Link>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>COD Status</th>
                  <th>Order Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((ord) => (
                  <tr key={ord._id}>
                    <td>
                      <Link to="/admin/orders" style={{ fontWeight: 600, color: 'var(--maroon-800)' }}>
                        {ord.orderNumber}
                      </Link>
                    </td>
                    <td>{ord.shippingAddress?.fullName || ord.user?.name}</td>
                    <td>{formatDate(ord.createdAt)}</td>
                    <td><strong>{formatINR(ord.totalAmount)}</strong></td>
                    <td><span className={getStatusPillClass(ord.paymentStatus)}>{ord.paymentStatus}</span></td>
                    <td><span className={getStatusPillClass(ord.orderStatus)}>{ord.orderStatus}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="portal-panel">
          <div className="portal-panel__header">
            <h2 className="portal-panel__title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertTriangle size={16} color="var(--warning-text)" /> Low-Stock Alerts
            </h2>
            <Link to="/admin/inventory" style={{ fontSize: 12, color: 'var(--maroon-800)', fontWeight: 600 }}>
              Update Stock
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--ink-500)' }}>All sarees are above low-stock thresholds.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {lowStockProducts.map((p) => (
                <div key={p._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, paddingBottom: 8, borderBottom: '1px solid #eee' }}>
                  <div>
                    <strong>{p.name}</strong>
                    <div style={{ fontSize: 11, color: 'var(--ink-500)' }}>SKU: {p.sku}</div>
                  </div>
                  <span className={`status-pill ${p.stock === 0 ? 'pill-danger' : 'pill-warning'}`}>
                    {p.stock} left
                  </span>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid #ece7df' }}>
            <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 700, marginBottom: 10 }}>
              Best-Selling Sarees
            </h3>
            {topProducts.map((tp) => (
              <div key={tp._id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 230 }}>{tp.name}</span>
                <strong>{tp.soldCount} sold</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
