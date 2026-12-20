import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  FileStack,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function UploaderLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="portal-shell">
      <aside className={`portal-sidebar uploader-theme no-print ${sidebarOpen ? 'mobile-open' : ''}`}>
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
          <span className="portal-brand__role">Catalogue Uploader</span>
        </div>

        <nav className="portal-nav">
          <NavLink to="/uploader" end onClick={() => setSidebarOpen(false)}>
            <LayoutDashboard size={16} />
            <span>Dashboard & Status</span>
          </NavLink>
          <NavLink to="/uploader/products/new" onClick={() => setSidebarOpen(false)}>
            <PlusCircle size={16} />
            <span>Add New Saree</span>
          </NavLink>
          <NavLink to="/uploader/products" end onClick={() => setSidebarOpen(false)}>
            <FileStack size={16} />
            <span>My Submissions</span>
          </NavLink>
        </nav>

        <div className="portal-sidebar-footer">
          <div style={{ color: '#fff', fontWeight: 600 }}>{user?.name}</div>
          <div>{user?.email}</div>
          <div style={{ marginTop: 8, fontSize: 11, color: '#c4b8ab' }}>
            Role Restriction: Submissions require Admin approval before publication.
          </div>
        </div>
      </aside>

      <div className="portal-main">
        <header className="portal-topbar no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={18} />
            </button>
            <strong style={{ fontSize: 14, color: 'var(--ink-700)' }}>
              Product Uploader Workspace
            </strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Link to="/" className="btn btn-outline btn-sm">
              <ExternalLink size={14} /> Storefront
            </Link>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                logout('uploader');
                showToast('Signed out of Uploader portal.');
                navigate('/uploader/login');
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
