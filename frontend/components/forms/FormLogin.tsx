'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import Input from '@/components/common/Input';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';

export default function FormLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login, token, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';

  // PROTEKSI GUEST ROUTE: Jika user sudah login, langsung lempar keluar
  useEffect(() => {
    if (!authLoading && token) {
      router.replace(redirectTo);
    }
  }, [token, authLoading, router, redirectTo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login({ email, kata_sandi: password });
      router.push(redirectTo);
    } catch (err: any) {
      setError(err?.message || 'Login gagal');
    } finally {
      setIsLoading(false);
    }
  };

  // Jangan tampilkan form jika sedang mengecek state auth atau user sudah terautentikasi
  if (authLoading || token) {
    return null;
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-gray-100 bg-white p-8 shadow-xl sm:p-10">
      <div className="mb-8 text-center">
        <h1 className="mb-2 text-3xl font-black text-neutral-900">Selamat Datang</h1>
        <p className="text-sm text-gray-500">Masuk ke akun Cermat Putra Anda</p>
      </div>

      {error && <Alert type="error" message={error} className="mb-5" />}

      <form onSubmit={handleSubmit} className="space-y-5">
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="email@example.com"
        />
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="block text-sm font-bold text-gray-700">Password</label>
            <Link href="#" className="text-xs font-semibold text-primary-600 hover:text-primary-700">
              Lupa Password?
            </Link>
          </div>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="Masukkan password Anda"
          />
        </div>
        <Button type="submit" isLoading={isLoading} className="w-full py-3 text-base">
          Masuk
        </Button>
      </form>

      <div className="my-6 flex items-center before:mt-0.5 before:flex-1 before:border-t before:border-gray-200 after:mt-0.5 after:flex-1 after:border-t after:border-gray-200">
        <p className="mx-4 mb-0 text-center text-xs font-semibold text-gray-400">ATAU</p>
      </div>

      <button
        type="button"
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-neutral-700 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-200"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
        </svg>
        Lanjutkan dengan Google
      </button>

      <p className="mt-8 text-center text-sm font-medium text-gray-600">
        Belum punya akun?{' '}
        <Link href="/register" className="font-bold text-primary-600 hover:text-primary-700 hover:underline">
          Daftar sekarang
        </Link>
      </p>
    </div>
  );
}