import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../services/api.js';
import { SeoHead } from '../../components/common/SeoHead.jsx';

export function LoginPage({ portalRole = null }) {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const heading =
    portalRole === 'admin'
      ? 'Administrator Sign In'
      : portalRole === 'uploader'
      ? 'Product Uploader Sign In'
      : 'Welcome Back to KalaVastra';

  const subtitle =
    portalRole === 'admin'
      ? 'Sign in to manage orders, inventory, product approvals, and analytics.'
      : portalRole === 'uploader'
      ? 'Sign in to submit new saree listings, upload photographs, and track Admin approvals.'
      : 'Sign in to view your saved sarees, addresses, and Cash on Delivery orders.';

  const fillDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login({ email, password, portalRole });
      showToast(`Signed in as ${user.name}.`, 'success');
      if (user.role === 'admin') navigate('/admin', { replace: true });
      else if (user.role === 'uploader') navigate('/uploader', { replace: true });
      else navigate(location.state?.from || '/account', { replace: true });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 480, paddingTop: 56, paddingBottom: 72 }}>
      <SeoHead title={heading} />
      <div className="surface-card" style={{ padding: 32 }}>
        <span className="eyebrow" style={{ color: 'var(--gold-700)', marginBottom: 6 }}>
          {portalRole ? `${portalRole} Portal` : 'Patron Account'}
        </span>
        <h1 style={{ fontSize: 32, marginBottom: 8 }}>{heading}</h1>
        <p style={{ color: 'var(--ink-500)', fontSize: 14, marginBottom: 24 }}>{subtitle}</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              required
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              required
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {!portalRole && (
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, fontSize: 13 }}>
            <Link to="/forgot-password" style={{ color: 'var(--maroon-800)' }}>Forgot Password?</Link>
            <Link to="/register" style={{ color: 'var(--maroon-800)', fontWeight: 600 }}>Create Account</Link>
          </div>
        )}

        {/* Demo Credentials Box for Client Presentation */}
        <div style={{ marginTop: 24, paddingTop: 18, borderTop: '1px solid var(--border-subtle)', fontSize: 12, color: 'var(--ink-500)' }}>
          <div style={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8, color: 'var(--ink-700)' }}>
            Client Demo Accounts
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {(!portalRole || portalRole === 'customer') && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => fillDemo('ananya@example.com', 'Customer@123')}
              >
                Use Customer Demo
              </button>
            )}
            {portalRole === 'admin' && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => fillDemo('admin@kalavastra.in', 'Admin@123')}
              >
                Use Admin Demo
              </button>
            )}
            {portalRole === 'uploader' && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => fillDemo('uploader@kalavastra.in', 'Uploader@123')}
              >
                Use Uploader Demo
              </button>
            )}
          </div>
          <div style={{ marginTop: 12, display: 'flex', gap: 14 }}>
            <Link to="/login" style={{ textDecoration: 'underline' }}>Customer Login</Link>
            <Link to="/admin/login" style={{ textDecoration: 'underline' }}>Admin Login</Link>
            <Link to="/uploader/login" style={{ textDecoration: 'underline' }}>Uploader Login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });
      showToast('Welcome to KalaVastra! Your account is ready.', 'success');
      navigate('/account');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 500, paddingTop: 48, paddingBottom: 72 }}>
      <SeoHead title="Create Account" canonicalPath="/register" />
      <div className="surface-card" style={{ padding: 32 }}>
        <span className="eyebrow" style={{ color: 'var(--gold-700)', marginBottom: 6 }}>Join KalaVastra</span>
        <h1 style={{ fontSize: 32, marginBottom: 8 }}>Create Your Patron Account</h1>
        <p style={{ color: 'var(--ink-500)', fontSize: 14, marginBottom: 22 }}>
          Save shipping addresses, curate your wishlist, and track Cash on Delivery orders effortlessly.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              required
              minLength={2}
              className="form-input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Email Address *</label>
            <input
              type="email"
              required
              className="form-input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Mobile Number</label>
            <input
              type="tel"
              className="form-input"
              placeholder="+91 98765 43210"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Password (min 8 chars) *</label>
              <input
                type="password"
                required
                minLength={8}
                className="form-input"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password *</label>
              <input
                type="password"
                required
                minLength={8}
                className="form-input"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p style={{ marginTop: 18, textAlign: 'center', fontSize: 13 }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--maroon-800)', fontWeight: 600 }}>Sign In</Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setResult(data);
      showToast('Reset request processed.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 480, paddingTop: 56, paddingBottom: 72 }}>
      <SeoHead title="Forgot Password" canonicalPath="/forgot-password" />
      <div className="surface-card" style={{ padding: 32 }}>
        <h1 style={{ fontSize: 30, marginBottom: 8 }}>Reset Your Password</h1>
        <p style={{ color: 'var(--ink-500)', fontSize: 14, marginBottom: 20 }}>
          Enter your registered email to generate a secure password reset token.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Registered Email</label>
            <input
              type="email"
              required
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Generating...' : 'Generate Reset Link'}
          </button>
        </form>

        {result && (
          <div style={{ marginTop: 18, padding: 14, background: 'var(--bg-cream)', fontSize: 13 }}>
            <p style={{ margin: '0 0 8px' }}>{result.message}</p>
            {result.demoResetToken && (
              <Link
                to={`/reset-password?token=${result.demoResetToken}`}
                className="btn btn-secondary btn-sm"
              >
                Open Password Reset Page
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', { token, newPassword });
      showToast(data.message, 'success');
      navigate('/login');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 480, paddingTop: 56, paddingBottom: 72 }}>
      <SeoHead title="Set New Password" />
      <div className="surface-card" style={{ padding: 32 }}>
        <h1 style={{ fontSize: 30, marginBottom: 16 }}>Choose a New Password</h1>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Reset Token</label>
            <input
              type="text"
              required
              className="form-input"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">New Password (min 8 characters)</label>
            <input
              type="password"
              required
              minLength={8}
              className="form-input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Updating...' : 'Reset Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
