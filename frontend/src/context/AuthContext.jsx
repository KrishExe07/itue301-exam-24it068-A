import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const STORAGE_KEY = 'swiftparcel_auth';

const readStoredAuth = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { token: null, customer: null };
    const parsed = JSON.parse(raw);
    return {
      token: parsed.token || null,
      customer: parsed.customer || null,
    };
  } catch {
    return { token: null, customer: null };
  }
};

export function AuthProvider({ children }) {
  const initial = readStoredAuth();
  const [token, setToken] = useState(initial.token);
  const [customer, setCustomer] = useState(initial.customer);

  const role = customer?.role || null;

  const login = (newToken, newCustomer) => {
    setToken(newToken);
    setCustomer(newCustomer);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ token: newToken, customer: newCustomer })
    );
  };

  const logout = () => {
    setToken(null);
    setCustomer(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider value={{ customer, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
