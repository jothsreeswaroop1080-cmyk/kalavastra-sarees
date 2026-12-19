import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

export function ProtectedRoute({ allowedRoles, redirectTo = '/login', children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ padding: '72px 24px', textAlign: 'center', color: 'var(--ink-500)' }}>
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to={redirectTo} state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'uploader') return <Navigate to="/uploader" replace />;
    return <Navigate to="/" replace />;
  }

  return children;
}
