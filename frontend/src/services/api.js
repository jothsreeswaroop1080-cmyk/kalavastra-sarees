import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const TOKEN_KEYS = {
  customer: 'kv_token_customer',
  admin: 'kv_token_admin',
  uploader: 'kv_token_uploader',
};

export function getPortalFromPath(pathname = '') {
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.startsWith('/uploader')) return 'uploader';
  return 'customer';
}

export function getStoredToken(portal) {
  const key = TOKEN_KEYS[portal] || TOKEN_KEYS.customer;
  return localStorage.getItem(key);
}

export function setStoredToken(portal, token) {
  const key = TOKEN_KEYS[portal] || TOKEN_KEYS.customer;
  if (token) localStorage.setItem(key, token);
  else localStorage.removeItem(key);
}

export function clearStoredToken(portal) {
  const key = TOKEN_KEYS[portal] || TOKEN_KEYS.customer;
  localStorage.removeItem(key);
}

function resolvePortalForRequest(url = '') {
  if (url.startsWith('/admin')) return 'admin';
  if (url.startsWith('/uploader')) return 'uploader';
  if (url.startsWith('/customer')) return 'customer';
  if (typeof window !== 'undefined') {
    return getPortalFromPath(window.location.pathname);
  }
  return 'customer';
}

export const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  // Respect explicit Authorization header when provided (e.g. hydrating a specific role session)
  if (!config.headers.Authorization) {
    const portal = config.portal || resolvePortalForRequest(config.url || '');
    const token = getStoredToken(portal);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'Unable to process your request right now.';
    return Promise.reject(new Error(message));
  }
);

const BACKEND_ORIGIN = API_BASE.startsWith('http')
  ? API_BASE.replace(/\/api\/?$/, '')
  : '';

export function getMediaUrl(url) {
  if (!url) return '/images/sarees/banarasi-crimson.jpg';
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  if (url.startsWith('/uploads/') && BACKEND_ORIGIN) {
    return `${BACKEND_ORIGIN}${url}`;
  }
  if (url.startsWith('/')) {
    return url;
  }
  return `/${url}`;
}
