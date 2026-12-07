# Playwright Integration Testing - CermatPutra Frontend

Dokumentasi lengkap untuk menjalankan integration testing menggunakan Playwright.

## 📋 Prerequisites

1. **Node.js** (v18 atau lebih baru)
2. **Backend & Database** harus berjalan:
   - Backend: `http://localhost:3001`
   - PostgreSQL: `localhost:5435`
3. **Akun Testing** harus sudah dibuat di database

## 🔐 Setup Kredensial Testing

### 1. Copy Template Environment Variables

```bash
cp .env.test.example .env.test
```

### 2. Isi Kredensial Test User

Edit file `.env.test`:

```env
TEST_USER_EMAIL=your-test-user@example.com
TEST_USER_PASSWORD=YourSecurePassword123
```

**⚠️ PENTING:**
- **JANGAN** gunakan akun production atau akun pribadi
- **JANGAN** commit file `.env.test` ke Git (sudah di-ignore)
- Gunakan password yang kuat dan unik untuk testing
- Akun testing harus memiliki role `PELANGGAN`

### 3. Buat Test User di Database

Jalankan helper script untuk membuat test user:

```bash
node tests/helpers/create-test-user.js
```

Script ini akan:
- Mencoba login dengan kredensial dari `.env.test`
- Jika gagal, membuat akun baru via API register
- Mengkonfirmasi akun sudah ada dan siap digunakan

## 🚀 Menjalankan Test

### Jalankan Semua Test

```bash
# Sequential mode (recommended untuk auth tests)
npx playwright test tests/auth.integration.spec.ts --workers=1

# Parallel mode
npx playwright test
```

### Jalankan Test Spesifik

```bash
# Test autentikasi saja
npx playwright test tests/auth.integration.spec.ts

# Test produk saja
npx playwright test tests/produk.integration.spec.ts

# Test dengan UI mode (debugging)
npx playwright test --ui

# Test dengan headed browser (lihat browser)
npx playwright test --headed
```

### Environment Variables di PowerShell

Jika `.env.test` tidak ter-load otomatis, set manual:

```powershell
$env:TEST_USER_EMAIL='test.user@cermatputra.com'
$env:TEST_USER_PASSWORD='TestPassword123!'
npx playwright test
```

## 📊 Test Coverage

### Auth Tests (`tests/auth.integration.spec.ts`)

- ✅ Halaman login berhasil dimuat
- ✅ Halaman register berhasil dimuat
- ✅ Validasi form kosong
- ✅ Error message untuk kredensial salah
- ✅ Login berhasil dengan kredensial valid
- ✅ Session tersimpan di localStorage
- ✅ Session bertahan setelah reload
- ✅ Logout berhasil dan session dibersihkan
- ✅ Protected page menampilkan prompt login
- ✅ User yang sudah login tidak bisa akses halaman guest
- ✅ Validasi password matching di register

### Product Tests (`tests/produk.integration.spec.ts`)

- ✅ Halaman produk berhasil dimuat
- ✅ Grid produk ditampilkan dari backend API
- ✅ Detail produk ditampilkan dengan benar
- ✅ Handle API error gracefully
- ✅ Interaksi dengan product cards
- ✅ Section produk ditampilkan dengan struktur benar
- ✅ Konsistensi data antara API dan UI

## 🔧 Troubleshooting

### Error: "Environment variables tidak ditemukan"

**Penyebab**: File `.env.test` belum dibuat atau kredensial kosong

**Solusi**:
```bash
# 1. Copy template
cp .env.test.example .env.test

# 2. Edit dan isi kredensial
# 3. Jalankan test lagi
```

### Error: "LOGIN TEST USER GAGAL"

**Penyebab**: Akun testing belum ada di database atau password salah

**Solusi**:
```bash
# 1. Pastikan backend & database berjalan
docker start ecommerce_db
cd backend && npm run dev

# 2. Buat test user
node tests/helpers/create-test-user.js

# 3. Verifikasi kredensial di .env.test sesuai
```

### Error: "Cannot reach database"

**Penyebab**: PostgreSQL container tidak berjalan

**Solusi**:
```bash
# Start PostgreSQL container
docker start ecommerce_db

# Restart backend
cd backend && npm run dev
```

### Test Flaky (Gagal Sesekali)

**Penyebab**: Race condition di parallel mode

**Solusi**:
```bash
# Gunakan sequential mode untuk auth tests
npx playwright test tests/auth.integration.spec.ts --workers=1

# Atau gunakan retry
npx playwright test --retries=1
```

## 📝 Best Practices

### Keamanan
- ✅ Selalu gunakan environment variables untuk kredensial
- ✅ Jangan hardcode password di test file
- ✅ Gunakan `.gitignore` untuk `.env.test`
- ✅ Gunakan akun testing terpisah dari production

### Test Independence
- ✅ Setiap test harus independen (tidak depend on test lain)
- ✅ Clear localStorage sebelum setiap test
- ✅ Gunakan fresh data untuk setiap test run

### Maintainability
- ✅ Gunakan selector yang robust (placeholder, role, text)
- ✅ Hindari selector by class name atau ID yang bisa berubah
- ✅ Group related assertions dalam satu test

## 📚 Resources

- [Playwright Documentation](https://playwright.dev/)
- [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- [Next.js Testing](https://nextjs.org/docs/testing)

## 🤝 Contributing

Saat menambah test baru:

1. Ikuti naming convention: `should [action] [expected result]`
2. Tambahkan comment untuk complex logic
3. Update dokumentasi ini jika ada perubahan setup
4. Pastikan test pass di local sebelum commit
