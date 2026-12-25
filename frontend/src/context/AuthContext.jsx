import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const ROLE_HOME = {
  student: '/student/dashboard',
  professor: '/professor/dashboard',
  hod: '/hod/dashboard',
  super_admin: '/admin/dashboard',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem('cs_token') || sessionStorage.getItem('cs_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      localStorage.removeItem('cs_token');
      sessionStorage.removeItem('cs_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async ({ identifier, password, rememberMe }) => {
    const { data } = await api.post('/auth/login', { identifier, password, rememberMe });
    if (rememberMe) {
      localStorage.setItem('cs_token', data.token);
      sessionStorage.removeItem('cs_token');
    } else {
      sessionStorage.setItem('cs_token', data.token);
      localStorage.removeItem('cs_token');
    }
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network error during logout cleanup
    } finally {
      localStorage.removeItem('cs_token');
      sessionStorage.removeItem('cs_token');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, logout, refreshUser: loadSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
