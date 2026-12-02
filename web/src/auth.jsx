import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, tokens } from './api';
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null), [ready, setReady] = useState(false);
  useEffect(() => { (tokens.access ? api('/auth/me').then((u) => setUser(u.user || u)).catch(() => tokens.clear()) : Promise.resolve()).finally(() => setReady(true)); }, []);
  const enter = useCallback((d) => { tokens.set(d); setUser(d.user); return d.user; }, []);
  const login = (identifier, password) => api('/auth/login', { method: 'POST', body: { identifier, password } }).then(enter);
  const register = (b) => api('/auth/register', { method: 'POST', body: b }).then(enter);
  const changePassword = (currentPassword, newPassword) => api('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } }).then(enter);
  const refreshUser = () => api('/auth/me').then((u) => { setUser(u.user || u); return u.user || u; });
  const logout = async () => { try { await api('/auth/logout', { method: 'POST', body: { refreshToken: tokens.refresh } }); } catch {} tokens.clear(); setUser(null); };
  return <Ctx.Provider value={{ user, ready, login, register, logout, refreshUser, changePassword }}>{children}</Ctx.Provider>;
}
