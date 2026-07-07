import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  fetchMe,
  loginUser,
  registerUser,
  setAuthToken,
} from '../services/api';

const AuthContext = createContext(null);

const TOKEN_KEY = 'plantpal_token';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!token);

  const applyToken = useCallback((t) => {
    if (t) {
      localStorage.setItem(TOKEN_KEY, t);
      setAuthToken(t);
      setToken(t);
    } else {
      localStorage.removeItem(TOKEN_KEY);
      setAuthToken(null);
      setToken(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    if (token) {
      setAuthToken(token);
      setLoading(true);
      fetchMe()
        .then(setUser)
        .catch(() => {
          applyToken(null);
        })
        .finally(() => setLoading(false));
    } else {
      setAuthToken(null);
      setUser(null);
      setLoading(false);
    }
  }, [token, applyToken]);

  const login = useCallback(
    async (email, password) => {
      const data = await loginUser({ email, password });
      applyToken(data.access_token);
    },
    [applyToken]
  );

  const register = useCallback(
    async (payload) => {
      await registerUser(payload);
      const data = await loginUser({ email: payload.email, password: payload.password });
      applyToken(data.access_token);
    },
    [applyToken]
  );

  const logout = useCallback(() => {
    applyToken(null);
  }, [applyToken]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      login,
      register,
      logout,
      isAuthenticated: !!user,
    }),
    [user, token, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
