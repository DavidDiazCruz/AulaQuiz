import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { setUnauthorizedHandler, tokenStore } from '../api/client';
import { authApi } from '../api/services';

const AuthContext = createContext(null);

export const homeFor = (role) =>
  ({ TEACHER: '/docente', STUDENT: '/estudiante', ADMIN: '/admin' })[role] || '/';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const clearSession = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (tokenStore.get()) {
        clearSession();
        navigate('/login', { replace: true, state: { expired: true } });
      }
    });
  }, [clearSession, navigate]);

  useEffect(() => {
    if (!tokenStore.get()) {
      setLoading(false);
      return;
    }
    authApi.me()
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  const applyAuth = useCallback((response) => {
    tokenStore.set(response.token);
    setUser(response.user);
    return response.user;
  }, []);

  const login = useCallback(async (credentials) => applyAuth(await authApi.login(credentials)), [applyAuth]);
  const register = useCallback(async (payload) => applyAuth(await authApi.register(payload)), [applyAuth]);

  const logout = useCallback(async () => {
    await authApi.logout();
    clearSession();
    navigate('/', { replace: true });
  }, [clearSession, navigate]);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, setUser, isAuthenticated: !!user }),
    [user, loading, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
