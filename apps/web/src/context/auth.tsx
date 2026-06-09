import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export interface AuthUser {
  token: string;
  role: 'ADMIN' | 'CUSTOMER';
  email: string;
  sub: string;
  customerId?: string;
  userId?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  login: (token: string) => void;
  logout: () => void;
}

const TOKEN_KEY = 'finhub_token';

function parseJwt(t: string): Record<string, unknown> {
  try {
    return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
  } catch {
    return {};
  }
}

function tokenToUser(token: string): AuthUser | null {
  const payload = parseJwt(token);
  if (!payload.role || !payload.email) return null;
  return {
    token,
    role: payload.role as 'ADMIN' | 'CUSTOMER',
    email: payload.email as string,
    sub: payload.sub as string,
    customerId: payload.customerId as string | undefined,
    userId: payload.userId as string | undefined,
  };
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const stored = localStorage.getItem(TOKEN_KEY);
    return stored ? tokenToUser(stored) : null;
  });

  useEffect(() => {
    const stored = localStorage.getItem(TOKEN_KEY);
    if (stored && !user) setUser(tokenToUser(stored));
  }, []);

  const login = useCallback((token: string) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(tokenToUser(token));
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
