'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Pengguna, LoginData, RegisterData, AuthResponse } from '@/types/pengguna.types';
import apiClient from '@/lib/api';

interface AuthContextType {
  pengguna: Pengguna | null;
  token: string | null;
  login: (data: LoginData) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function clearGuestCart() {
  try {
    localStorage.removeItem('guestCart');
    localStorage.removeItem('cart');
    localStorage.removeItem('keranjang');
    window.dispatchEvent(new Event('cart-cleared-after-login'));
  } catch (error) {
    console.error('Error clearing guest cart:', error);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [pengguna, setPengguna] = useState<Pengguna | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Fungsi buat nge-fetch profile asli dari backend pake token yang kesimpen
  const fetchProfile = async (currentToken: string) => {
    try {
      // Pastiin interceptor Axios udah masukin Bearer Token
      const res = await apiClient.get('/auth/profile');
      if (res.data && res.data.data) {
        setPengguna(res.data.data);
        localStorage.setItem('pengguna', JSON.stringify(res.data.data));
      }
    } catch (err) {
      console.error('Gagal narik profile, token mungkin expired:', err);
      logout(); // Kalo gagal, bersihin sesi
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('token');

      if (storedToken) {
        setToken(storedToken);
        // Validasi token dengan narik profile terbaru dari DB
        await fetchProfile(storedToken);
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (data: LoginData) => {
    try {
      // Nembak API aslinya
      const response = await apiClient.post<AuthResponse>('/auth/login', data);

      const newToken = response.data.data.token;
      const user = response.data.data.pengguna;

      setToken(newToken);
      setPengguna(user);

      localStorage.setItem('token', newToken);
      localStorage.setItem('pengguna', JSON.stringify(user));

      clearGuestCart();
    } catch (err: any) {
      // Lemparkan pesan error asli dari backend (misal: "Password salah")
      throw new Error(err.response?.data?.message || 'Gagal login, periksa kembali email dan kata sandi Anda.');
    }
  };

  const register = async (data: RegisterData) => {
    try {
      // Register dulu ke API
      await apiClient.post('/auth/register', data);

      // Kalo sukses, otomatisin login biar user nggak usah ngetik ulang
      await login({ email: data.email, kata_sandi: data.kata_sandi });

    } catch (err: any) {
      throw new Error(err.response?.data?.message || 'Registrasi gagal, email mungkin sudah digunakan.');
    }
  };

  const logout = () => {
    setToken(null);
    setPengguna(null);
    localStorage.removeItem('token');
    localStorage.removeItem('pengguna');
    // Opsional: Redirect ke home setelah logout
    if (typeof window !== 'undefined') {
       window.location.href = '/';
    }
  };

  return (
    <AuthContext.Provider value={{ pengguna, token, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}