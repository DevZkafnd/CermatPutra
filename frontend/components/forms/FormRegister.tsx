'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import Input from '@/components/common/Input';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';

export default function FormRegister() {
  const [namaDepan, setNamaDepan] = useState('');
  const [namaBelakang, setNamaBelakang] = useState('');
  const [email, setEmail] = useState('');
  const [nomorTelepon, setNomorTelepon] = useState('');
  const [password, setPassword] = useState('');
  const [konfirmasiPassword, setKonfirmasiPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { register, token, loading: authLoading } = useAuth();
  const router = useRouter();

  // PROTEKSI GUEST ROUTE: Jika user sudah login, langsung lempar ke /
  useEffect(() => {
    if (!authLoading && token) {
      router.replace('/');
    }
  }, [token, authLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== konfirmasiPassword) {
      setError('Password dan Konfirmasi Password tidak cocok!');
      return;
    }

    if (password.length < 8) {
      setError('Password minimal harus 8 karakter!');
      return;
    }

    setIsLoading(true);

    try {
      const namaLengkap = `${namaDepan.trim()} ${namaBelakang.trim()}`.trim();
      await register({
        nama: namaLengkap,
        email,
        kata_sandi: password,
        nomor_telepon: nomorTelepon,
      });
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Registrasi gagal, silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading || token) {
    return null;
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-gray-100 bg-white p-8 shadow-xl sm:p-10">
      <div className="mb-8 text-center">
        <h1 className="mb-2 text-3xl font-black text-neutral-900">Daftar Akun</h1>
        <p className="text-sm text-gray-500">Bergabung dengan Cermat Putra</p>
      </div>

      {error && <Alert type="error" message={error} className="mb-5" />}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
          <Input
            label="Nama Depan"
            type="text"
            value={namaDepan}
            onChange={(e) => setNamaDepan(e.target.value)}
            required
            placeholder="John"
          />
          <Input
            label="Nama Belakang"
            type="text"
            value={namaBelakang}
            onChange={(e) => setNamaBelakang(e.target.value)}
            required
            placeholder="Doe"
          />
        </div>
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="email@example.com"
        />
        <Input
          label="Nomor Telepon"
          type="tel"
          value={nomorTelepon}
          onChange={(e) => setNomorTelepon(e.target.value)}
          required
          placeholder="081234567890"
        />
        <Input
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          placeholder="Minimal 8 karakter"
        />
        <Input
          label="Konfirmasi Password"
          type="password"
          value={konfirmasiPassword}
          onChange={(e) => setKonfirmasiPassword(e.target.value)}
          required
          placeholder="Ketik ulang password"
        />

        <div className="pt-2">
          <Button type="submit" isLoading={isLoading} className="w-full py-3 text-base">
            Daftar Sekarang
          </Button>
        </div>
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
        Daftar dengan Google
      </button>

      <p className="mt-8 text-center text-sm font-medium text-gray-600">
        Sudah punya akun?{' '}
        <Link href="/login" className="font-bold text-primary-600 hover:text-primary-700 hover:underline">
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}