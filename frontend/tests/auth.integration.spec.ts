/**
 * Integration Test: Autentikasi CermatPutra Frontend
 * 
 * Menguji:
 * - Halaman login dan register
 * - Validasi form
 * - Login dengan kredensial salah
 * - Login berhasil dengan kredensial valid
 * - Session management (token dan localStorage)
 * - Logout
 * - Protected routes
 * 
 * KEAMANAN:
 * - Kredensial test HARUS disediakan via environment variables
 * - File .env.test TIDAK boleh di-commit ke repository
 * - Tidak ada fallback credentials hardcoded
 */

import { test, expect } from '@playwright/test';

// Base URL dari Playwright config
const BASE_URL = 'http://localhost:3000';
const API_URL = 'http://localhost:3001/api/v1';

// Validasi environment variables untuk keamanan
const TEST_USER_EMAIL = process.env.TEST_USER_EMAIL;
const TEST_USER_PASSWORD = process.env.TEST_USER_PASSWORD;

// Throw error jika kredensial tidak tersedia
if (!TEST_USER_EMAIL || !TEST_USER_PASSWORD) {
  throw new Error(
    '\n\n' +
    '❌ KONFIGURASI TEST TIDAK LENGKAP\n\n' +
    'Environment variables untuk testing tidak ditemukan.\n' +
    'Silakan buat file frontend/.env.test dengan isi:\n\n' +
    '  TEST_USER_EMAIL=your-test-user@example.com\n' +
    '  TEST_USER_PASSWORD=YourSecurePassword123\n\n' +
    'CATATAN:\n' +
    '- Gunakan akun testing khusus yang sudah dibuat secara manual\n' +
    '- Jangan gunakan akun production atau akun pribadi\n' +
    '- File .env.test sudah di-ignore oleh Git untuk keamanan\n' +
    '- Akun testing harus sudah ada di database sebelum menjalankan test\n'
  );
}

const TEST_USER = {
  email: TEST_USER_EMAIL,
  password: TEST_USER_PASSWORD,
};

test.describe('Autentikasi - Integration Test', () => {
  
  // Setup: Pastikan user logout sebelum setiap test untuk independensi
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    
    // Clear localStorage untuk memastikan clean state
    await page.evaluate(() => {
      localStorage.clear();
    });
  });

  test('should load login page successfully', async ({ page }) => {
    await page.goto('/login');
    
    // Verifikasi heading login muncul
    await expect(page.getByRole('heading', { name: /selamat datang/i })).toBeVisible();
    
    // Verifikasi form input email dan password ada - gunakan placeholder
    const emailInput = page.getByPlaceholder(/email@example.com/i);
    const passwordInput = page.getByPlaceholder(/masukkan password/i);
    
    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    
    // Verifikasi tombol submit - gunakan exact text
    await expect(page.getByRole('button', { name: 'Masuk' })).toBeVisible();
    
    // Verifikasi link ke register
    await expect(page.getByRole('link', { name: /daftar sekarang/i })).toBeVisible();
  });

  test('should load register page successfully', async ({ page }) => {
    await page.goto('/register');
    
    // Verifikasi heading register
    await expect(page.getByRole('heading', { name: /daftar akun/i })).toBeVisible();
    
    // Verifikasi semua form field ada - gunakan placeholder
    await expect(page.getByPlaceholder(/john/i)).toBeVisible(); // Nama Depan
    await expect(page.getByPlaceholder(/doe/i)).toBeVisible(); // Nama Belakang
    await expect(page.getByPlaceholder(/email@example.com/i)).toBeVisible(); // Email
    await expect(page.getByPlaceholder(/081234567890/i)).toBeVisible(); // Nomor Telepon
    await expect(page.getByPlaceholder(/minimal 8 karakter/i)).toBeVisible(); // Password
    await expect(page.getByPlaceholder(/ketik ulang password/i)).toBeVisible(); // Konfirmasi Password
    
    // Verifikasi tombol submit
    await expect(page.getByRole('button', { name: /daftar sekarang/i })).toBeVisible();
    
    // Verifikasi link ke login
    await expect(page.getByRole('link', { name: /masuk di sini/i })).toBeVisible();
  });

  test('should validate empty form submission on login', async ({ page }) => {
    await page.goto('/login');
    
    // Klik tombol masuk tanpa isi form
    await page.getByRole('button', { name: 'Masuk' }).click();
    
    // Browser HTML5 validation akan mencegah submit
    // Verifikasi form masih di halaman yang sama
    await expect(page).toHaveURL(/\/login/);
  });

  test('should show error message for invalid credentials', async ({ page }) => {
    await page.goto('/login');
    
    // Isi form dengan kredensial yang salah - gunakan placeholder selector
    await page.getByPlaceholder(/email@example.com/i).fill('wrong@example.com');
    await page.getByPlaceholder(/masukkan password/i).fill('wrongpassword');
    
    // Submit form
    await page.getByRole('button', { name: 'Masuk' }).click();
    
    // Tunggu dan verifikasi pesan error muncul
    // Alert component harus visible
    const errorMessage = page.locator('[role="alert"], .alert, .error').first();
    await expect(errorMessage).toBeVisible({ timeout: 10000 });
    
    // Verifikasi masih di halaman login (tidak redirect)
    await expect(page).toHaveURL(/\/login/);
  });

  test('should login successfully with valid credentials and store session', async ({ page, request }) => {
    // STEP 1: Verifikasi test user dapat login (akun harus sudah ada)
    // Test ini mengasumsikan akun testing sudah disiapkan secara manual di database
    const loginResponse = await request.post(`${API_URL}/auth/login`, {
      data: {
        email: TEST_USER.email,
        kata_sandi: TEST_USER.password
      }
    });

    // Jika login gagal, tampilkan error yang jelas
    if (!loginResponse.ok()) {
      const errorBody = await loginResponse.json();
      throw new Error(
        '\n\n' +
        '❌ LOGIN TEST USER GAGAL\n\n' +
        `Status: ${loginResponse.status()}\n` +
        `Message: ${errorBody.message || 'Unknown error'}\n\n` +
        'TROUBLESHOOTING:\n' +
        '1. Pastikan akun testing sudah dibuat di database:\n' +
        `   Email: ${TEST_USER.email}\n` +
        '2. Pastikan password di .env.test sesuai dengan database\n' +
        '3. Pastikan backend sedang berjalan di http://localhost:3001\n' +
        '4. Cek koneksi database backend\n'
      );
    }

    // STEP 2: Login via UI
    await page.goto('/login');
    
    await page.getByPlaceholder(/email@example.com/i).fill(TEST_USER.email);
    await page.getByPlaceholder(/masukkan password/i).fill(TEST_USER.password);
    
    // Submit login form
    await page.getByRole('button', { name: 'Masuk' }).click();
    
    // STEP 3: Verifikasi redirect ke homepage setelah login berhasil
    await expect(page).toHaveURL('/', { timeout: 15000 });
    
    // STEP 4: Verifikasi token tersimpan di localStorage
    const token = await page.evaluate(() => localStorage.getItem('token'));
    expect(token).toBeTruthy();
    expect(typeof token).toBe('string');
    expect(token.length).toBeGreaterThan(20); // JWT token cukup panjang
    
    // STEP 5: Verifikasi data pengguna tersimpan di localStorage
    const penggunaStr = await page.evaluate(() => localStorage.getItem('pengguna'));
    expect(penggunaStr).toBeTruthy();
    
    const pengguna = JSON.parse(penggunaStr!);
    expect(pengguna.email).toBe(TEST_USER.email);
    expect(pengguna.nama).toBeTruthy();
    expect(pengguna.id).toBeTruthy();
    
    // STEP 6: Verifikasi UI menampilkan nama user (bukan tombol Login)
    // Header harus menampilkan nama user atau link Profil
    await expect(page.getByRole('link', { name: /profil/i })).toBeVisible();
    
    console.log('✅ Login berhasil dan session tersimpan dengan benar');
  });

  test('should maintain session after page reload', async ({ page, request }) => {
    // STEP 1: Login dulu (reuse logic dari test sebelumnya)
    const loginResponse = await request.post(`${API_URL}/auth/login`, {
      data: {
        email: TEST_USER.email,
        kata_sandi: TEST_USER.password
      }
    });

    expect(loginResponse.ok()).toBeTruthy();
    const loginData = await loginResponse.json();
    const token = loginData.data.token;
    const pengguna = loginData.data.pengguna;

    // STEP 2: Set token dan pengguna di localStorage manually
    await page.goto('/');
    await page.evaluate(({ token, pengguna }) => {
      localStorage.setItem('token', token);
      localStorage.setItem('pengguna', JSON.stringify(pengguna));
    }, { token, pengguna });

    // STEP 3: Reload halaman
    await page.reload();
    
    // STEP 4: Verifikasi session masih ada
    const storedToken = await page.evaluate(() => localStorage.getItem('token'));
    expect(storedToken).toBe(token);
    
    // STEP 5: Verifikasi UI masih menunjukkan user login
    await expect(page.getByRole('link', { name: /profil/i })).toBeVisible();
    
    console.log('✅ Session bertahan setelah reload');
  });

  test('should logout successfully and clear session', async ({ page, request }) => {
    // STEP 1: Login dulu
    const loginResponse = await request.post(`${API_URL}/auth/login`, {
      data: {
        email: TEST_USER.email,
        kata_sandi: TEST_USER.password
      }
    });

    const loginData = await loginResponse.json();
    const token = loginData.data.token;
    const pengguna = loginData.data.pengguna;

    // Set session
    await page.goto('/');
    await page.evaluate(({ token, pengguna }) => {
      localStorage.setItem('token', token);
      localStorage.setItem('pengguna', JSON.stringify(pengguna));
    }, { token, pengguna });

    await page.reload();

    // STEP 2: Verifikasi user sudah login
    await expect(page.getByRole('link', { name: /profil/i })).toBeVisible();

    // STEP 3: Buka menu user dan klik logout
    // Di desktop, link profil ada di top bar
    await page.getByRole('link', { name: /profil/i }).click();
    
    // Tunggu navigasi ke halaman profil
    await expect(page).toHaveURL(/\/profil/, { timeout: 10000 });
    
    // Tunggu halaman profil fully loaded - verifikasi header "Ubah Profil" muncul
    await expect(page.getByRole('heading', { name: /ubah profil/i })).toBeVisible({ timeout: 15000 });
    
    // Scroll ke bawah untuk melihat tombol logout
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(500); // Beri waktu untuk scroll animation
    
    // Cari tombol logout di halaman profil - gunakan text exact "Keluar"
    const logoutButton = page.getByRole('button', { name: 'Keluar' });
    await expect(logoutButton).toBeVisible({ timeout: 10000 });
    
    // Klik logout
    await logoutButton.click();
    
    // STEP 4: Verifikasi redirect ke homepage
    await expect(page).toHaveURL('/', { timeout: 10000 });
    
    // STEP 5: Verifikasi localStorage dibersihkan
    const tokenAfterLogout = await page.evaluate(() => localStorage.getItem('token'));
    const penggunaAfterLogout = await page.evaluate(() => localStorage.getItem('pengguna'));
    
    expect(tokenAfterLogout).toBeNull();
    expect(penggunaAfterLogout).toBeNull();
    
    // STEP 6: Verifikasi UI kembali menampilkan tombol Login/Register
    await expect(page.getByRole('link', { name: /login/i }).first()).toBeVisible();
    
    console.log('✅ Logout berhasil dan session dibersihkan');
  });

  test('should show login prompt on protected page when not authenticated', async ({ page }) => {
    // STEP 1: Tanpa login, coba akses halaman yang butuh auth
    await page.goto('/profil');
    
    // STEP 2: Halaman tidak redirect, tapi menampilkan pesan untuk login
    // Verifikasi pesan "Harap login terlebih dahulu" muncul
    await expect(page.getByText(/harap login terlebih dahulu/i)).toBeVisible({ timeout: 10000 });
    
    // STEP 3: Verifikasi tombol/link login tersedia - ambil yang di main content (bukan header)
    const loginButton = page.getByRole('main').getByRole('link', { name: /login/i });
    await expect(loginButton).toBeVisible();
    
    console.log('✅ Protected route menampilkan prompt login');
  });

  test('should redirect authenticated user away from login page', async ({ page, request }) => {
    // STEP 1: Login dulu
    const loginResponse = await request.post(`${API_URL}/auth/login`, {
      data: {
        email: TEST_USER.email,
        kata_sandi: TEST_USER.password
      }
    });

    const loginData = await loginResponse.json();
    const token = loginData.data.token;
    const pengguna = loginData.data.pengguna;

    // Set session
    await page.goto('/');
    await page.evaluate(({ token, pengguna }) => {
      localStorage.setItem('token', token);
      localStorage.setItem('pengguna', JSON.stringify(pengguna));
    }, { token, pengguna });

    // STEP 2: Coba akses halaman login
    await page.goto('/login');
    
    // STEP 3: Harus redirect ke homepage karena sudah login
    await expect(page).toHaveURL('/', { timeout: 10000 });
    
    console.log('✅ User yang sudah login tidak bisa akses halaman login');
  });

  test('should validate password matching on register', async ({ page }) => {
    await page.goto('/register');
    
    // Isi form dengan password yang tidak matching - gunakan placeholder
    await page.getByPlaceholder(/john/i).fill('Test');
    await page.getByPlaceholder(/doe/i).fill('User');
    await page.getByPlaceholder(/email@example.com/i).fill('newuser@test.com');
    await page.getByPlaceholder(/081234567890/i).fill('081234567890');
    await page.getByPlaceholder(/minimal 8 karakter/i).fill('Password123!');
    await page.getByPlaceholder(/ketik ulang password/i).fill('DifferentPassword123!');
    
    // Submit form
    await page.getByRole('button', { name: /daftar sekarang/i }).click();
    
    // Verifikasi error message muncul - cari alert yang ada teks, bukan yang kosong
    const errorAlert = page.locator('.bg-red-50, .bg-red-100').filter({ hasText: /tidak cocok|password/i });
    await expect(errorAlert).toBeVisible({ timeout: 10000 });
    await expect(errorAlert).toContainText(/tidak cocok/i);
    
    // Verifikasi masih di halaman register
    await expect(page).toHaveURL(/\/register/);
    
    console.log('✅ Validasi password matching berfungsi');
  });
});
