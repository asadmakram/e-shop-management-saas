import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import api from '../services/api';

type UserRole = 'admin' | 'pos_user' | 'user';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  currency: string;
}

interface AuthContextData {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<AuthUser>;
  logout: () => void;
}

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  tenantName: string;
  tenantSlug: string;
  currency: string;
}

const AuthContext = createContext<AuthContextData | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('eshop_token');
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/auth/profile')
      .then((response) => setUser(response.data))
      .catch(() => {
        localStorage.removeItem('eshop_token');
        localStorage.removeItem('eshop_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    const payload: AuthUser = response.data.user;
    localStorage.setItem('eshop_token', response.data.token);
    localStorage.setItem('eshop_user', JSON.stringify(payload));
    setUser(payload);
    return payload;
  };

  const register = async (payload: RegisterPayload) => {
    const response = await api.post('/auth/register', payload);
    const userPayload: AuthUser = response.data.user;
    localStorage.setItem('eshop_token', response.data.token);
    localStorage.setItem('eshop_user', JSON.stringify(userPayload));
    setUser(userPayload);
    return userPayload;
  };

  const logout = () => {
    localStorage.removeItem('eshop_token');
    localStorage.removeItem('eshop_user');
    setUser(null);
  };

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
