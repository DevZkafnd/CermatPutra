# Backend E-Commerce

Backend API untuk sistem E-Commerce B2C menggunakan Node.js, Express.js, dan Prisma ORM.

## 🚀 Current Status

**Phase 1-8 Complete** - Production Ready for Frontend Integration

✅ Authentication & Authorization  
✅ Product Management (CRUD + Image Upload)  
✅ Shopping Cart  
✅ Address Management  
✅ Native Biteship Integration (Area Search + Shipping Rates)  
✅ Voucher System with Auto Cart Calculation  
✅ Order Management & Checkout  
✅ Midtrans Payment Integration (Snap + Webhook)  
✅ Swagger API Documentation

---

## 📁 Struktur Folder

```
/backend
├── /src
│   ├── /config          # Database, Swagger, Midtrans configuration
│   ├── /controllers     # Request handlers (business logic entry point)
│   ├── /services        # Business logic layer
│   ├── /routes          # API route definitions
│   ├── /middlewares     # Auth, validation, upload middlewares
│   ├── /utils           # Helper functions (JWT, bcrypt, response)
│   └── index.js         # Entry point aplikasi
├── /prisma
│   ├── schema.prisma    # Database schema (11 models)
│   └── seed.js          # Data seeder
├── /public
│   └── /uploads         # Product image storage
├── Dockerfile
├── .dockerignore
├── package.json
├── prog.md              # Progress tracker
├── API.md               # Complete API documentation
└── command.md           # Developer command cheat sheet
```

---

## 🏗️ Clean Architecture

Saya menggunakan clean architecture untuk memisahkan concern:

1. **Routes** - Mendefinisikan endpoint API + Swagger docs
2. **Controllers** - Menerima request, validasi input, memanggil services
3. **Services** - Business logic utama
4. **Prisma** - Database access layer (ORM)
5. **Middlewares** - Auth, validation, upload
6. **Utils** - Helper functions (JWT, response formatting)

---

## 📊 API Endpoints

### 🔐 Authentication
- ✅ `POST /api/v1/auth/register` - Register pengguna baru
- ✅ `POST /api/v1/auth/login` - Login pengguna
- ✅ `GET /api/v1/auth/profile` - Profil pengguna (protected)

### 📦 Products
- ✅ `GET /api/v1/produk` - List produk (pagination, search, filter)
- ✅ `GET /api/v1/produk/:id` - Detail produk
- ✅ `POST /api/v1/produk` - Tambah produk (admin, multipart upload)
- ✅ `PUT /api/v1/produk/:id` - Update produk (admin, multipart upload)
- ✅ `DELETE /api/v1/produk/:id` - Hapus produk (admin)

### 🛒 Shopping Cart
- ✅ `GET /api/v1/keranjang` - View cart dengan total otomatis
- ✅ `POST /api/v1/keranjang` - Add to cart
- ✅ `PUT /api/v1/keranjang/:itemId` - Update quantity
- ✅ `DELETE /api/v1/keranjang/:itemId` - Remove item

### 📍 Address & Shipping
- ✅ `GET /api/v1/alamat` - List alamat user
- ✅ `POST /api/v1/alamat` - Tambah alamat (support biteship_area_id)
- ✅ `PUT /api/v1/alamat/:id` - Update alamat
- ✅ `DELETE /api/v1/alamat/:id` - Hapus alamat
- ✅ `GET /api/v1/alamat/biteship-areas?search=...` - Search Biteship areas (autocomplete)
- ✅ `POST /api/v1/alamat/ongkir/biteship` - Calculate shipping rates (Biteship API)
- ✅ `POST /api/v1/alamat/cod/verifikasi` - Verify COD eligibility (legacy)

### 🎟️ Vouchers
- ✅ `GET /api/v1/voucher` - List active vouchers
- ✅ `POST /api/v1/voucher/validate` - Validate voucher (auto cart calculation)
- ✅ `GET /api/v1/voucher/admin` - List all vouchers (admin, pagination)
- ✅ `POST /api/v1/voucher` - Create voucher (admin)
- ✅ `PUT /api/v1/voucher/:id` - Update voucher (admin)
- ✅ `DELETE /api/v1/voucher/:id` - Delete voucher (admin)

### 💳 Orders & Payments
- ✅ `POST /api/v1/pesanan/checkout` - Checkout with Midtrans integration
- ✅ `GET /api/v1/pesanan` - Order history
- ✅ `GET /api/v1/pesanan/:id` - Order detail
- ✅ `POST /api/v1/pesanan/webhook` - Midtrans webhook handler (public)

---

## 🗄️ Database Schema

Schema database lengkap ada di `prisma/schema.prisma`. 11 model utama:

1. **Pengguna** - User authentication & profile
2. **Produk** - Product catalog
3. **KategoriProduk** - Product categories
4. **Voucher** - Discount vouchers
5. **Keranjang** - Shopping cart
6. **ItemKeranjang** - Cart items
7. **Pesanan** - Orders (with kurir, layanan_kurir, nomor_resi)
8. **ItemPesanan** - Order items
9. **Pembayaran** - Payment tracking (Midtrans integration)
10. **Alamat** - Shipping addresses (with biteship_area_id)
11. **Ulasan** - Product reviews

---

## 🚀 Setup Development

### Prerequisites
- Docker Desktop installed
- Node.js 20+ (for local development)
- PostgreSQL 15+ (via Docker)

### Quick Start

```bash
# Clone repository
git clone <repository-url>
cd backend

# Start all services with Docker Compose
docker-compose up -d

# Check logs
docker-compose logs -f backend

# Access Swagger UI
open http://localhost:3001/api-docs

# Access Prisma Studio
docker exec -it ecommerce_backend npx prisma studio --hostname 0.0.0.0
open http://localhost:5555
```

### Development Commands

```bash
# Generate Prisma Client
docker exec -it ecommerce_backend npx prisma generate

# Run migrations
docker exec -it ecommerce_backend npx prisma migrate dev

# Seed database
docker exec -it ecommerce_backend npm run seed

# View logs
docker-compose logs -f backend

# Restart backend
docker-compose restart backend
```

**Complete command reference:** See `command.md`

---

## 🔧 Environment Variables

Key environment variables (see `.env` file):

```bash
# Database
DATABASE_URL="postgresql://postgres:postgres@db:5432/ecommerce_db"

# JWT
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
JWT_EXPIRES_IN="7d"

# Midtrans
MIDTRANS_SERVER_KEY="your-midtrans-server-key"
MIDTRANS_CLIENT_KEY="your-midtrans-client-key"
MIDTRANS_IS_PRODUCTION="false"

# Biteship
BITESHIP_API_KEY="your-biteship-api-key"
BITESHIP_ORIGIN_AREA_ID="your-warehouse-area-id"

# Server
PORT=3001
NODE_ENV="development"
```

---

## 📚 Documentation

- **API Documentation:** `API.md` - Complete endpoint reference
- **Progress Tracker:** `prog.md` - Phase completion status
- **Command Cheat Sheet:** `command.md` - Developer commands
- **Swagger UI:** `http://localhost:3001/api-docs` - Interactive API docs

---

## 🧪 Testing API

### Using Swagger UI
1. Open `http://localhost:3001/api-docs`
2. Click "Authorize" button
3. Enter JWT token: `Bearer <your_token>`
4. Test endpoints directly from browser

### Using cURL

```bash
# Register
curl -X POST http://localhost:3001/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"nama":"Test","email":"test@example.com","kata_sandi":"password123"}'

# Login
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","kata_sandi":"password123"}'

# Get Products
curl http://localhost:3001/api/v1/produk

# Checkout (with JWT token)
curl -X POST http://localhost:3001/api/v1/pesanan/checkout \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your_token>" \
  -d '{"alamat_id":"uuid","kurir":"jne","layanan_kurir":"REG","ongkir":18000}'
```

---

## 🔒 Security Features

- ✅ Password hashing dengan bcrypt (10 salt rounds)
- ✅ JWT authentication dengan expiry (7 days)
- ✅ CORS configured (whitelist origins)
- ✅ Helmet.js untuk HTTP security headers
- ✅ Input validation dengan express-validator
- ✅ Environment variables untuk secrets
- ✅ Docker network isolation
- ✅ Midtrans signature verification (SHA-512)
- ✅ File upload validation (type, size)
- ✅ SQL injection protection (via Prisma)

---

## 🌐 Production Deployment

### Cloudflare Tunnel (Recommended)

```bash
# Install cloudflared
winget install --id Cloudflare.cloudflared

# Expose backend to public URL
cloudflared tunnel --url http://localhost:3001

# Public URL: https://cp-api.xerme.work
```

### Environment Configuration
- Set `MIDTRANS_IS_PRODUCTION="true"` for production
- Use production Midtrans keys
- Configure Midtrans webhook URL: `https://cp-api.xerme.work/api/v1/pesanan/webhook`
- Set `NODE_ENV="production"`

---

## 🔄 What's Next?

### Pending Features (Phase 9-12)
- ⏳ Product Reviews (Phase 9)
- ⏳ Cloudinary Image Upload (Phase 10)
- ⏳ Email Notifications with Nodemailer (Phase 11)
- ⏳ Admin Dashboard API (Phase 12)
- ⏳ Rate Limiting
- ⏳ API Testing (Jest/Supertest)
- ⏳ Redis Caching

See `prog.md` for detailed phase breakdown.

---

## 🤝 Contributing

Please read `CONTRIBUTING.md` for contribution guidelines.

---

## 📄 License

MIT License - See `LICENSE` file for details.

---

**Tech Stack:**
- Runtime: Node.js 20
- Framework: Express.js 4.18
- ORM: Prisma 5.9
- Database: PostgreSQL 15
- Auth: JWT + bcrypt
- Payment: Midtrans Snap API
- Shipping: Biteship API
- Upload: Multer
- Docs: Swagger/OpenAPI 3.0
- Container: Docker + Docker Compose

**Last Updated:** December 2024  
**Status:** ✅ Phase 1-8 Complete - Ready for Frontend Integration
