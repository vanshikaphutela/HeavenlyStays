import React, { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext();
const defaultApiUrl = import.meta.env.PROD
  ? ''
  : 'http://localhost:5001';
const configuredApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '');
const pointsToLocalApi = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configuredApiUrl);
// Production requests use Vercel's same-origin /api rewrite. This also prevents
// a local .env value accidentally baked into the Vercel build from breaking login.
export const API_URL = (import.meta.env.PROD
  ? (configuredApiUrl && !pointsToLocalApi ? configuredApiUrl : '')
  : configuredApiUrl || defaultApiUrl).replace(/\/$/, '');

export async function apiRequest(path, { token, ...options } = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: { ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(`Cannot connect to the Heavenly Stays API (${API_URL || `${window.location.origin}/api`}). The backend may be waking up or its CORS settings may not allow this website yet. Please retry shortly.`);
    }
    throw error;
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('currentUser') || 'null'); } catch { return null; }
  });
  const [token, setToken] = useState(() => localStorage.getItem('authToken'));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) {
      apiRequest('/api/auth/me', { token }).then(({ user: current }) => setUser(current)).catch(() => {
        setToken(null); setUser(null); localStorage.removeItem('authToken'); localStorage.removeItem('currentUser');
      });
    }
  }, []);
  useEffect(() => {
    if (user) localStorage.setItem('currentUser', JSON.stringify(user));
    else localStorage.removeItem('currentUser');
  }, [user]);

  const saveSession = (data) => {
    localStorage.setItem('authToken', data.token);
    setToken(data.token); setUser(data.user);
    return data.user;
  };
  const register = async (email, password, role, name) => {
    setLoading(true);
    try { return await apiRequest('/api/auth/signup', { method: 'POST', body: JSON.stringify({ email, password, role, name }) }); }
    finally { setLoading(false); }
  };
  const verifyOtp = async (email, otp) => saveSession(await apiRequest('/api/auth/verify-otp', { method: 'POST', body: JSON.stringify({ email, otp }) }));
  const login = async (email, password) => {
    setLoading(true);
    try { return saveSession(await apiRequest('/api/auth/signin', { method: 'POST', body: JSON.stringify({ email, password }) })); }
    finally { setLoading(false); }
  };
  const logout = () => { setUser(null); setToken(null); localStorage.removeItem('authToken'); };
  const updateUser = async (data) => {
    const { user: updated } = await apiRequest('/api/profile', { token, method: 'PATCH', body: JSON.stringify(data) });
    const merged = { ...updated, ...data };
    setUser(merged); return merged;
  };

  return <AuthContext.Provider value={{ user, token, login, register, verifyOtp, logout, updateUser, loading }}>{children}</AuthContext.Provider>;
};
export const useAuth = () => useContext(AuthContext);
