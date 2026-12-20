import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  api,
  TOKEN_KEYS,
  getPortalFromPath,
  getStoredToken,
  setStoredToken,
  clearStoredToken,
} from '../services/api.js';

const AuthContext = createContext(null);

const PORTALS = ['customer', 'admin', 'uploader'];

export function AuthProvider({ children }) {
  const location = useLocation();
  const activePortal = getPortalFromPath(location.pathname);

  const [sessions, setSessions] = useState({
    customer: null,
    admin: null,
    uploader: null,
  });
  const [loading, setLoading] = useState(true);

  const hydratePortal = useCallback(async (portal) => {
    const token = getStoredToken(portal);
    if (!token) return null;
    try {
      const { data } = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      // Ensure stored token actually belongs to a compatible role for that portal
      if (portal === 'admin' && data.user.role !== 'admin') {
        clearStoredToken(portal);
        return null;
      }
      if (portal === 'uploader' && !['uploader', 'admin'].includes(data.user.role)) {
        clearStoredToken(portal);
        return null;
      }
      return data.user;
    } catch {
      clearStoredToken(portal);
      return null;
    }
  }, []);

  const hydrateAll = useCallback(async () => {
    // Clean up legacy shared token key if present from earlier version
    localStorage.removeItem('kv_token');

    const [customer, admin, uploader] = await Promise.all(
      PORTALS.map((p) => hydratePortal(p))
    );
    setSessions({ customer, admin, uploader });
    setLoading(false);
  }, [hydratePortal]);

  useEffect(() => {
    hydrateAll();
  }, [hydrateAll]);

  // Keep multiple browser tabs synchronized when any portal signs in or signs out
  useEffect(() => {
    const onStorage = (e) => {
      if (!e.key || Object.values(TOKEN_KEYS).includes(e.key)) {
        hydrateAll();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [hydrateAll]);

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    const targetPortal = credentials.portalRole || data.user.role || 'customer';
    const normalizedPortal = PORTALS.includes(targetPortal) ? targetPortal : 'customer';

    setStoredToken(normalizedPortal, data.token);
    setSessions((prev) => ({
      ...prev,
      [normalizedPortal]: data.user,
    }));
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    setStoredToken('customer', data.token);
    setSessions((prev) => ({
      ...prev,
      customer: data.user,
    }));
    return data.user;
  };

  const logout = (portalOverride) => {
    const targetPortal = portalOverride || activePortal;
    clearStoredToken(targetPortal);
    setSessions((prev) => ({
      ...prev,
      [targetPortal]: null,
    }));
  };

  const refreshUser = async (portalOverride) => {
    const targetPortal = portalOverride || activePortal;
    const freshUser = await hydratePortal(targetPortal);
    setSessions((prev) => ({
      ...prev,
      [targetPortal]: freshUser,
    }));
    return freshUser;
  };

  // On /uploader, allow an active uploader session (or fallback admin session if admin inspects uploader)
  const user =
    activePortal === 'uploader'
      ? sessions.uploader || sessions.admin
      : sessions[activePortal];

  return (
    <AuthContext.Provider
      value={{
        user,
        sessions,
        activePortal,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
