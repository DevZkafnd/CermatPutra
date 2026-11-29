# API Documentation - E-Commerce Backend

Dokumentasi lengkap semua endpoint API yang tersedia di backend E-Commerce B2C.

**Base URL:** `/api/v1`  
**Swagger UI:** `http://localhost:3001/api/v1/docs` atau `https://cp-api.xerme.work/api/v1/docs`

---

## 📋 **Table of Contents**

1. [Authentication](#authentication)
2. [Products](#products)
3. [Shopping Cart](#shopping-cart)
4. [Address & Shipping](#address--shipping)
5. [Vouchers](#vouchers)
6. [Orders & Checkout](#orders--checkout)
7. [Error Responses](#error-responses)

---

## 🔐 **Authentication**

### Register User
**POST** `/auth/register`

Register pengguna baru dengan role default `PELANGGAN`.

**Request Body:**
```json
{
  "nama": "John Doe",
  "email": "john@example.com",
  "kata_sandi": "password123",
  "nomor_telepon": "081234567890"
}
```

**Response (201 Created):**
```json
{
  "status": "success",
  "message": "Berhasil mendaftar",
  "data": {
    "id": "uuid",
    "nama": "John Doe",
    "email": "john@example.com",
    "nomor_telepon": "081234567890",
    "role": "PELANGGAN",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### Login User
**POST** `/auth/login`

Login dengan email dan password, returns JWT token.

**Request Body:**
```json
{
  "email": "john@example.com",
  "kata_sandi": "password123"
}
```

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil login",
  "data": {
    "id": "uuid",
    "nama": "John Doe",
    "email": "john@example.com",
    "role": "PELANGGAN",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### Login with Google OAuth
**POST** `/auth/google`

Login menggunakan Google Sign-In (ID Token dari Google Identity Services).

**Request Body:**
```json
{
  "credential": "eyJhbGciOiJSUzI1NiIsImtpZCI6IjdlMDljNDFjNTYzZjM4NDM3MjgxODA..."
}
```

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil login dengan Google",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "pengguna": {
      "id": "uuid",
      "nama": "John Doe",
      "email": "john@gmail.com",
      "role": "PELANGGAN",
      "dibuat_pada": "2024-01-15T10:30:00.000Z",
      "diperbarui_pada": "2024-01-15T10:30:00.000Z"
    }
  }
}
```

**Response (400 Bad Request - Missing Credential):**
```json
{
  "status": "error",
  "message": "Google credential wajib diisi"
}
```

**Response (401 Unauthorized - Invalid Token):**
```json
{
  "status": "error",
  "message": "Google token tidak valid atau sudah kadaluarsa"
}
```

**Notes:**
- Frontend uses Google Identity Services (popup flow) to obtain the credential (Google ID Token)
- If email doesn't exist, a new user account is automatically created with role `PELANGGAN`
- Returns the same JWT token format as standard login for seamless integration

---

### Get Profile
**GET** `/auth/profile`

🔒 **Protected** - Requires Bearer Token

Mendapatkan profil pengguna yang sedang login.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil mengambil profil",
  "data": {
    "id": "uuid",
    "nama": "John Doe",
    "email": "john@example.com",
    "nomor_telepon": "081234567890",
    "role": "PELANGGAN",
    "dibuat_pada": "2024-01-15T10:30:00.000Z",
    "diperbarui_pada": "2024-01-15T10:30:00.000Z"
  }
}
```

---

## 📦 **Products**

### Get All Products
**GET** `/produk`

List semua produk dengan pagination, search, dan filter.

**Query Parameters:**
- `kueri` (string, optional) - Keyword pencarian produk
- `kategori` (string, optional) - Slug kategori untuk filter
- `halaman` (integer, default: 1) - Nomor halaman
- `batas` (integer, default: 10) - Jumlah item per halaman

**Example Request:**
```
GET /api/v1/produk?kueri=laptop&kategori=elektronik&halaman=1&batas=20
```

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil mengambil daftar produk",
  "data": {
    "produk": [
      {
        "id": "uuid",
        "nama": "Laptop Gaming Pro X",
        "slug": "laptop-gaming-pro-x",
        "deskripsi": "Laptop gaming dengan performa tinggi",
        "harga": 15000000,
        "berat_gram": 1500,
        "stok": 50,
        "gambar_url": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/ecommerce_produk/laptop-gaming-pro-x.jpg",
        "is_aktif": true,
        "kategori": {
          "id": "uuid",
          "nama": "Elektronik",
          "slug": "elektronik"
        }
      }
    ],
    "pagination": {
      "total": 100,
      "halaman": 1,
      "batas": 20,
      "total_halaman": 5
    }
  }
}
```

---

### Get Product Detail
**GET** `/produk/:id`

Mendapatkan detail lengkap produk beserta ulasan.

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil mengambil detail produk",
  "data": {
    "id": "uuid",
    "nama": "Laptop Gaming Pro X",
    "slug": "laptop-gaming-pro-x",
    "deskripsi": "Laptop gaming dengan performa tinggi...",
    "harga": 15000000,
    "berat_gram": 1500,
    "stok": 50,
    "gambar_url": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/ecommerce_produk/laptop-gaming-pro-x.jpg",
    "is_aktif": true,
    "kategori": {
      "id": "uuid",
      "nama": "Elektronik",
      "slug": "elektronik"
    },
    "ulasan": [
      {
        "id": "uuid",
        "rating": 5,
        "komentar": "Produk sangat bagus!",
        "pengguna": {
          "nama": "Customer Name"
        },
        "dibuat_pada": "2024-01-15T10:30:00.000Z"
      }
    ]
  }
}
```

---

### Create Product (Admin Only)
**POST** `/produk`

🔒 **Protected** - Requires Bearer Token + Admin Role

**Headers:**
```
Authorization: Bearer <admin_token>
Content-Type: multipart/form-data
```

**Request Body (FormData):**
- `kategoriId` (uuid, required)
- `nama` (string, required)
- `deskripsi` (string, optional)
- `harga` (integer, required)
- `berat_gram` (integer, required)
- `stok` (integer, required)
- `gambar` (file, optional) - Uploaded to Cloudinary, jpg/jpeg/png/webp, auto-resized to 800x800px limit

**Response (201 Created):**
```json
{
  "status": "success",
  "message": "Berhasil menambahkan produk baru",
  "data": {
    "id": "uuid",
    "nama": "Laptop Gaming Pro X",
    "slug": "laptop-gaming-pro-x",
    "gambar_url": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/ecommerce_produk/laptop-gaming-pro-x.jpg",
    ...
  }
}
```

---

### Update Product (Admin Only)
**PUT** `/produk/:id`

🔒 **Protected** - Requires Bearer Token + Admin Role

**Headers & Body:** Same as Create Product (all fields optional)

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil memperbarui produk",
  "data": { ... }
}
```

---

### Delete Product (Admin Only)
**DELETE** `/produk/:id`

🔒 **Protected** - Requires Bearer Token + Admin Role

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil menghapus produk",
  "data": null
}
```

---

## 🛒 **Shopping Cart**

### Get Cart
**GET** `/keranjang`

🔒 **Protected** - Requires Bearer Token

Mendapatkan keranjang belanja dengan kalkulasi total otomatis.

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil mengambil keranjang",
  "data": {
    "id": "uuid",
    "pengguna_id": "uuid",
    "item": [
      {
        "id": "uuid",
        "produk_id": "uuid",
        "jumlah": 2,
        "produk": {
          "id": "uuid",
          "nama": "Laptop Gaming Pro X",
          "harga": 15000000,
          "gambar_url": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/ecommerce_produk/laptop-gaming-pro-x.jpg",
          "stok": 50
        },
        "subtotal": 30000000
      }
    ],
    "total_item": 2,
    "total_harga": 30000000
  }
}
```

---

### Add to Cart
**POST** `/keranjang`

🔒 **Protected** - Requires Bearer Token

**Request Body:**
```json
{
  "produkId": "uuid",
  "jumlah": 2
}
```

**Response (201 Created):**
```json
{
  "status": "success",
  "message": "Berhasil menambahkan item ke keranjang",
  "data": {
    "id": "uuid",
    "produk_id": "uuid",
    "jumlah": 2,
    "produk": { ... }
  }
}
```

---

### Update Cart Item
**PUT** `/keranjang/:itemId`

🔒 **Protected** - Requires Bearer Token

**Request Body:**
```json
{
  "jumlah": 3
}
```

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil mengupdate item",
  "data": { ... }
}
```

---

### Delete Cart Item
**DELETE** `/keranjang/:itemId`

🔒 **Protected** - Requires Bearer Token

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil menghapus item",
  "data": null
}
```

---

## 📍 **Address & Shipping**

### Get All Addresses
**GET** `/alamat`

🔒 **Protected** - Requires Bearer Token

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil mengambil daftar alamat",
  "data": [
    {
      "id": "uuid",
      "label": "Rumah",
      "nama_penerima": "John Doe",
      "nomor_telepon": "081234567890",
      "alamat_lengkap": "Jl. Contoh No. 123",
      "kota": "Jakarta",
      "provinsi": "DKI Jakarta",
      "kode_pos": "12345",
      "latitude": -6.200000,
      "longitude": 106.816666,
      "biteship_area_id": "IDNP4IDNC43IDND363IDNS4049",
      "is_utama": true
    }
  ]
}
```

---

### Get Biteship Areas (for Autocomplete)
**GET** `/alamat/biteship-areas?search=...`

🔒 **Protected** - Requires Bearer Token

Endpoint untuk autocomplete dropdown area Biteship.

**Query Parameters:**
- `search` (string, required) - Kata kunci pencarian (nama kecamatan/kota)

**Example:**
```
GET /api/v1/alamat/biteship-areas?search=Bojongsoang
```

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil mengambil daftar area Biteship",
  "data": {
    "areas": [
      {
        "id": "IDNP22IDNC1536IDND31IDNS1471",
        "name": "Bojongsoang",
        "administrative_division_level_1_name": "Jawa Barat",
        "administrative_division_level_2_name": "Bandung",
        "administrative_division_level_3_name": "Bojongsoang",
        "postal_code": "40288"
      }
    ]
  }
}
```

---

### Add Address
**POST** `/alamat`

🔒 **Protected** - Requires Bearer Token

**Request Body:**
```json
{
  "label": "Rumah",
  "nama_penerima": "John Doe",
  "nomor_telepon": "081234567890",
  "alamat_lengkap": "Jl. Contoh No. 123",
  "kota": "Jakarta",
  "provinsi": "DKI Jakarta",
  "kode_pos": "12345",
  "latitude": -6.200000,
  "longitude": 106.816666,
  "biteship_area_id": "IDNP4IDNC43IDND363IDNS4049",
  "is_utama": true
}
```

**Response (201 Created):**
```json
{
  "status": "success",
  "message": "Berhasil menambahkan alamat baru",
  "data": { ... }
}
```

---

### Update Address
**PUT** `/alamat/:id`

🔒 **Protected** - Requires Bearer Token

**Request Body:** Same as Add Address (all fields optional)

---

### Delete Address
**DELETE** `/alamat/:id`

🔒 **Protected** - Requires Bearer Token

---

### Calculate Shipping with Biteship (Legacy)
**POST** `/alamat/ongkir/biteship`

🔒 **Protected** - Requires Bearer Token

**Request Body:**
```json
{
  "originAreaId": "IDNP22IDNC1536IDND31IDNS1471",
  "destinationAreaId": "IDNP4IDNC43IDND363IDNS4049",
  "couriers": "jne,jnt,sicepat",
  "items": [
    {
      "name": "Laptop Gaming Pro X",
      "value": 15000000,
      "weight": 1500,
      "quantity": 1
    }
  ]
}
```

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil mengambil tarif pengiriman",
  "data": {
    "pricing": [
      {
        "courier_name": "JNE",
        "courier_code": "jne",
        "courier_service_name": "REG",
        "duration": "1-2 DAYS",
        "price": 18000
      },
      {
        "courier_name": "J&T",
        "courier_code": "jnt",
        "courier_service_name": "EZ",
        "duration": "2-3 DAYS",
        "price": 15000
      }
    ]
  }
}
```

---

## 🎟️ **Vouchers**

### Get Active Vouchers
**GET** `/voucher`

🔒 **Protected** - Requires Bearer Token

List voucher yang sedang aktif.

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil mengambil voucher aktif",
  "data": [
    {
      "id": "uuid",
      "kode": "DISKON10",
      "tipe_diskon": "PERSENTASE",
      "nilai_diskon": 10,
      "pembelian_minimum": 200000,
      "maksimal_diskon": 50000,
      "kuota": 100,
      "tanggal_mulai": "2024-01-01T00:00:00.000Z",
      "tanggal_berakhir": "2024-12-31T23:59:59.000Z"
    }
  ]
}
```

---

### Validate Voucher (with Auto Cart Calculation)
**POST** `/voucher/validate`

🔒 **Protected** - Requires Bearer Token

Validasi voucher dengan kalkulasi otomatis dari keranjang pengguna.

**Request Body:**
```json
{
  "kode": "DISKON10"
}
```

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Voucher valid",
  "data": {
    "valid": true,
    "voucher": {
      "id": "uuid",
      "kode": "DISKON10",
      "tipe_diskon": "PERSENTASE",
      "nilai_diskon": 10
    },
    "subtotal_keranjang": 500000,
    "diskon_dihitung": 50000,
    "total_setelah_diskon": 450000
  }
}
```

---

### Get All Vouchers (Admin Only)
**GET** `/voucher/admin`

🔒 **Protected** - Requires Bearer Token + Admin Role

**Query Parameters:**
- `halaman` (integer, default: 1)
- `batas` (integer, default: 20)

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil mengambil semua voucher",
  "data": {
    "voucher": [ ... ],
    "pagination": { ... }
  }
}
```

---

### Create Voucher (Admin Only)
**POST** `/voucher`

🔒 **Protected** - Requires Bearer Token + Admin Role

**Request Body:**
```json
{
  "kode": "LEBARAN2025",
  "tipe_diskon": "PERSENTASE",
  "nilai_diskon": 10,
  "pembelian_minimum": 200000,
  "maksimal_diskon": 50000,
  "kuota": 100,
  "tanggal_mulai": "2025-01-01T00:00:00Z",
  "tanggal_berakhir": "2025-12-31T23:59:59Z",
  "is_aktif": true
}
```

---

### Update Voucher (Admin Only)
**PUT** `/voucher/:id`

🔒 **Protected** - Requires Bearer Token + Admin Role

---

### Delete Voucher (Admin Only)
**DELETE** `/voucher/:id`

🔒 **Protected** - Requires Bearer Token + Admin Role

---

## 💳 **Orders & Checkout**

### Checkout (Create Order with Midtrans)
**POST** `/pesanan/checkout`

🔒 **Protected** - Requires Bearer Token

Create pesanan baru dari keranjang, integrate dengan Midtrans Snap.

**Request Body:**
```json
{
  "alamat_id": "uuid",
  "kurir": "jne",
  "layanan_kurir": "REG",
  "ongkir": 18000,
  "kode_voucher": "DISKON10",
  "catatan": "Tolong dibungkus rapi"
}
```

**Response (201 Created):**
```json
{
  "status": "success",
  "message": "Berhasil membuat pesanan",
  "data": {
    "pesanan": {
      "id": "uuid",
      "nomor_pesanan": "ORDER-1234567890-ABCD1234",
      "total_produk": 500000,
      "diskon": 50000,
      "ongkir": 18000,
      "total_pembayaran": 468000,
      "status": "MENUNGGU_PEMBAYARAN",
      "kurir": "jne",
      "layanan_kurir": "REG"
    },
    "ringkasan": {
      "subtotal": 500000,
      "diskon": 50000,
      "ongkir": 18000,
      "total_pembayaran": 468000
    },
    "snap_token": "66e4fa55-fdac-4ef9-91b5-733b97d1b862",
    "redirect_url": "https://app.sandbox.midtrans.com/snap/v3/redirection/..."
  }
}
```

---

### Get Order History
**GET** `/pesanan`

🔒 **Protected** - Requires Bearer Token

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil mengambil riwayat pesanan",
  "data": [
    {
      "id": "uuid",
      "nomor_pesanan": "ORDER-1234567890-ABCD1234",
      "total_pembayaran": 468000,
      "status": "DIBAYAR",
      "kurir": "jne",
      "layanan_kurir": "REG",
      "item": [ ... ],
      "alamat": { ... },
      "pembayaran": { ... },
      "dibuat_pada": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

---

### Get Order Detail
**GET** `/pesanan/:id`

🔒 **Protected** - Requires Bearer Token

**Response (200 OK):**
```json
{
  "status": "success",
  "message": "Berhasil mengambil detail pesanan",
  "data": {
    "id": "uuid",
    "nomor_pesanan": "ORDER-1234567890-ABCD1234",
    "total_produk": 500000,
    "diskon": 50000,
    "ongkir": 18000,
    "total_pembayaran": 468000,
    "status": "DIBAYAR",
    "kurir": "jne",
    "layanan_kurir": "REG",
    "nomor_resi": null,
    "catatan": "Tolong dibungkus rapi",
    "item": [
      {
        "id": "uuid",
        "nama_produk": "Laptop Gaming Pro X",
        "harga_satuan": 15000000,
        "jumlah": 2,
        "subtotal": 30000000,
        "produk": { ... }
      }
    ],
    "alamat": { ... },
    "pembayaran": {
      "id": "uuid",
      "metode_pembayaran": "jne REG",
      "jumlah": 468000,
      "status": "BERHASIL",
      "midtrans_token": "...",
      "url_pembayaran": "...",
      "tanggal_bayar": "2024-01-15T10:35:00.000Z"
    }
  }
}
```

---

### Midtrans Webhook Handler
**POST** `/pesanan/webhook`

⚠️ **Public Endpoint** - No Authentication Required (Called by Midtrans server)

Endpoint untuk menerima notifikasi pembayaran dari Midtrans.

**Request Body (from Midtrans):**
```json
{
  "order_id": "ORDER-1234567890-ABCD1234",
  "transaction_status": "settlement",
  "fraud_status": "accept",
  "signature_key": "3b5d1c2a7f8e9d0a...",
  "status_code": "200",
  "gross_amount": "468000.00",
  "payment_type": "gopay",
  "transaction_time": "2024-01-15 10:35:00"
}
```

**Response (200 OK):**
```json
{
  "sukses": true,
  "pesan": "Notifikasi berhasil diproses",
  "data": {
    "order_id": "ORDER-1234567890-ABCD1234",
    "status_pesanan": "DIBAYAR",
    "status_pembayaran": "BERHASIL"
  }
}
```

**Status Mapping:**
- `settlement` / `capture` → Pesanan: `DIBAYAR`, Pembayaran: `BERHASIL`
- `deny` / `cancel` → Pesanan: `DIBATALKAN`, Pembayaran: `GAGAL`
- `expire` → Pesanan: `DIBATALKAN`, Pembayaran: `EXPIRED`
- `pending` → Pesanan: `MENUNGGU_PEMBAYARAN`, Pembayaran: `PENDING`

---

## ❌ **Error Responses**

### Standard Error Format
```json
{
  "status": "error",
  "message": "Error message here"
}
```

### Common HTTP Status Codes
- `200 OK` - Request berhasil
- `201 Created` - Resource baru berhasil dibuat
- `400 Bad Request` - Request body tidak valid
- `401 Unauthorized` - Token tidak valid atau tidak ada
- `403 Forbidden` - User tidak memiliki akses
- `404 Not Found` - Resource tidak ditemukan
- `500 Internal Server Error` - Error di server

### Example Error Responses

**401 Unauthorized:**
```json
{
  "status": "error",
  "message": "Token tidak valid atau sudah kadaluarsa"
}
```

**403 Forbidden:**
```json
{
  "status": "error",
  "message": "Anda tidak memiliki akses ke resource ini"
}
```

**404 Not Found:**
```json
{
  "status": "error",
  "message": "Produk tidak ditemukan"
}
```

**400 Bad Request:**
```json
{
  "status": "error",
  "message": "Email sudah terdaftar"
}
```

---

## 📝 **Notes**

### Authentication
Semua endpoint yang memiliki 🔒 **Protected** label membutuhkan JWT Bearer Token di header:
```
Authorization: Bearer <your_jwt_token_here>
```

### Admin Only Endpoints
Endpoint dengan label **Admin Only** membutuhkan user dengan role `ADMIN` atau `SUPER_ADMIN`.

### Pagination
Endpoint yang support pagination menggunakan query parameters:
- `halaman` - Nomor halaman (default: 1)
- `batas` - Jumlah item per halaman (default: 10 atau 20)

### File Upload
Endpoint upload gambar menggunakan `Content-Type: multipart/form-data`.
- Cloud storage: Cloudinary
- Auto-transformation: 800x800px limit
- Supported formats: jpg, jpeg, png, webp
- Image URLs returned in format: `https://res.cloudinary.com/{cloud_name}/image/upload/...`

---

**Last Updated:** December 2024  
**API Version:** v1  
**Base URL:** `/api/v1`
