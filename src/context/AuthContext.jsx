import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, tokenStore, setUnauthorizedHandler } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(!!tokenStore.get());

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setStore(null);
  }, []);

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) return setLoading(false);
    try {
      const data = await api('/auth/me'); // verifies the token with the server
      setUser(data.user);
      setStore(data.store);
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    refresh();
  }, [logout, refresh]);

  const login = async (email, password) => {
    const data = await api('/auth/login', { method: 'POST', body: { email, password } });
    tokenStore.set(data.token);
    setUser(data.user);
    await refresh();
    return data.user;
  };

  const register = async (payload) => {
    const data = await api('/auth/register', { method: 'POST', body: payload });
    tokenStore.set(data.token);
    setUser(data.user);
    await refresh();
    return data.user;
  };

  return <AuthContext.Provider value={{ user, store, loading, login, register, logout, refresh, setUser }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
export const homeFor = (role) => ({ shopper: '/plans/new', supermarket: '/store/inventory', admin: '/admin' }[role] || '/');
