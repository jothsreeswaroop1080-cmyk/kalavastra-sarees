import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ClipboardCheck,
  Boxes,
  ShoppingCart,
  RotateCcw,
  Users,
  Tag,
  Image,
  BarChart3,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  MessageSquare,
  FolderTree,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/approvals', label: 'Approval Queue', icon: ClipboardCheck },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/orders', label: 'Orders (COD)', icon: ShoppingCart },
  { to: '/admin/returns', label: 'Returns & Cancels', icon: RotateCcw },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/coupons', label: 'Coupons', icon: Tag },
  { to: '/admin/banners', label: 'Banners & Reviews', icon: Image },
  { to: '/admin/inquiries', label: 'Support Inquiries', icon: MessageSquare },
  { to: '/admin/reports', label: 'Reports & Logs', icon: BarChart3 },
  { to: '/admin/settings', label: 'Store Settings', icon: Settings },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="portal-shell">
      <aside className={`portal-sidebar no-print ${sidebarOpen ? 'mobile-open' : ''}`}>
        <div className="portal-brand">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="portal-brand__title">KalaVastra</span>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(false)}
              style={{ background: 'none', border: 0, color: '#fff', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>
          </div>
          <span className="portal-brand__role">Admin Operations</span>
        </div>

        <nav className="portal-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="portal-sidebar-footer">
          <div style={{ color: '#fff', fontWeight: 600 }}>{user?.name}</div>
          <div>{user?.email}</div>
        </div>
      </aside>

      <div className="portal-main">
        <header className="portal-topbar no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={18} />
            </button>
            <strong style={{ fontSize: 14, color: 'var(--ink-700)' }}>
              KalaVastra Store Administration
            </strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Link to="/" className="btn btn-outline btn-sm">
              <ExternalLink size={14} /> View Storefront
            </Link>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                logout('admin');
                showToast('Signed out of Admin portal.');
                navigate('/admin/login');
              }}
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </header>

        <div className="portal-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
