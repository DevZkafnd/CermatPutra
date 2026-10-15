# Backend Command Cheat Sheet

Panduan lengkap command-line untuk development, debugging, dan deployment backend E-Commerce.

---

## 📊 **Database Management (Prisma)**

### Buka Prisma Studio (GUI Database)
Akses via browser di `http://localhost:5555`:
```bash
docker exec -it ecommerce_backend npx prisma studio --hostname 0.0.0.0
```

### Generate Prisma Client
Setelah mengubah `schema.prisma`:
```bash
docker exec -it ecommerce_backend npx prisma generate
```

### Run Database Migrations
```bash
docker exec -it ecommerce_backend npx prisma migrate dev --name nama_migration
```

### Reset Database (⚠️ DANGER - Hapus semua data!)
```bash
docker exec -it ecommerce_backend npx prisma migrate reset
```

### Seed Database
Populate database dengan data awal:
```bash
docker exec -it ecommerce_backend npm run seed
```

---

## 🐳 **Docker Operations**

### Build dan Start Containers
```bash
# Start semua services (detached mode)
docker-compose up -d

# Start dengan log output
docker-compose up
```

### Stop Containers
```bash
# Stop tanpa menghapus
docker-compose stop

# Stop dan hapus containers
docker-compose down
```

### Rebuild Containers (Force Recreate)
Berguna kalau file `.env` baru diubah atau ada perubahan Dockerfile:
```bash
docker-compose up -d --force-recreate

# Atau rebuild dari scratch
docker-compose up -d --build --force-recreate
```

### View Container Logs
```bash
# Semua services
docker-compose logs -f

# Backend only
docker-compose logs -f backend

# Frontend only
docker-compose logs -f frontend

# Database only
docker-compose logs -f db
```

### Execute Commands Inside Container
```bash
# Masuk ke backend container shell
docker exec -it ecommerce_backend sh

# Masuk ke database container
docker exec -it ecommerce_db psql -U postgres -d ecommerce_db
```

---

## 🔍 **Debugging Environment Variables**

### Check Environment Variables (Windows)
```bash
# View semua environment variables
docker exec -it ecommerce_backend printenv

# Filter specific variables (Windows CMD)
docker exec -it ecommerce_backend printenv | findstr MIDTRANS

# Filter specific variables (PowerShell)
docker exec -it ecommerce_backend printenv | Select-String MIDTRANS

# Filter specific variables (Linux/Mac)
docker exec -it ecommerce_backend printenv | grep MIDTRANS
```

### Verify Specific Env Variables
```bash
# Check Midtrans configuration
docker exec -it ecommerce_backend printenv | findstr MIDTRANS_SERVER_KEY
docker exec -it ecommerce_backend printenv | findstr MIDTRANS_IS_PRODUCTION

# Check Biteship configuration
docker exec -it ecommerce_backend printenv | findstr BITESHIP_API_KEY
docker exec -it ecommerce_backend printenv | findstr BITESHIP_ORIGIN_AREA_ID

# Check Database URL
docker exec -it ecommerce_backend printenv | findstr DATABASE_URL
```

---

## 🌐 **Cloudflare Tunnel Setup (Recommended for Webhooks)**

### Install Cloudflare Tunnel (Cloudflared)
```bash
# Windows (using winget)
winget install --id Cloudflare.cloudflared

# Or download from: https://github.com/cloudflare/cloudflared/releases
```

### Start Tunnel to Expose Backend
```bash
# Expose localhost:3001 to public URL
cloudflared tunnel --url http://localhost:3001
```

Cloudflare akan memberikan URL publik seperti: `https://xxx-xxx-xxx.trycloudflare.com`

**Configure Midtrans Webhook:**
- Login ke Midtrans Dashboard
- Settings → Configuration → Payment Notification URL
- Set ke: `https://cp-api.xerme.work/api/v1/pesanan/webhook` (atau URL tunnel anda)

---

## 🔗 **Alternative: Ngrok Tunneling (Legacy)**

### Install Ngrok
Download dari: https://ngrok.com/download

### Start Ngrok Tunnel
```bash
# Expose backend port to public
ngrok http 3001
```

Ngrok akan memberikan URL publik seperti: `https://xxxx-xx-xx-xx-xx.ngrok-free.app`

**Configure Midtrans Webhook:**
Set ke: `https://xxxx-xx-xx-xx-xx.ngrok-free.app/api/v1/pesanan/webhook`

---

## 📄 **API Documentation**

### Access Swagger UI
Buka browser di:
```
http://localhost:3001/api-docs
```

### Production API (via Cloudflare Tunnel)
```
https://cp-api.xerme.work/api-docs
```

---

## 🧪 **Testing API Endpoints**

### Example: Register User
```bash
curl -X POST http://localhost:3001/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "nama": "Test User",
    "email": "test@example.com",
    "kata_sandi": "password123",
    "nomor_telepon": "081234567890"
  }'
```

### Example: Login User
```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "kata_sandi": "password123"
  }'
```

### Example: Get Products
```bash
curl http://localhost:3001/api/v1/produk
```

### Example: Checkout with Bearer Token
```bash
curl -X POST http://localhost:3001/api/v1/pesanan/checkout \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE" \
  -d '{
    "alamat_id": "032eded1-3ce9-4913-ba60-f48081a50b2f",
    "kurir": "jne",
    "layanan_kurir": "REG",
    "ongkir": 18000,
    "kode_voucher": "DISKON10"
  }'
```

---

## 🗑️ **Cleanup & Maintenance**

### Remove Unused Docker Resources
```bash
# Remove stopped containers
docker container prune

# Remove unused images
docker image prune

# Remove unused volumes (⚠️ akan hapus database data!)
docker volume prune

# Remove everything unused
docker system prune -a
```

### Backup Database
```bash
# Backup ke file SQL
docker exec ecommerce_db pg_dump -U postgres ecommerce_db > backup_$(date +%Y%m%d).sql

# Restore dari backup
docker exec -i ecommerce_db psql -U postgres ecommerce_db < backup_20241215.sql
```

---

## 🚀 **Production Deployment Commands**

### Build Production Images
```bash
docker-compose -f docker-compose.prod.yml build
```

### Deploy to Production
```bash
docker-compose -f docker-compose.prod.yml up -d
```

### Check Production Logs
```bash
docker-compose -f docker-compose.prod.yml logs -f
```

---

## 🔧 **Environment Verification Script**

### Run Environment Check (PowerShell)
```powershell
.\check-environment.ps1
```

### Run Environment Check (Bash)
```bash
chmod +x check-environment.sh
./check-environment.sh
```

---

## 📝 **Useful Development Tips**

### Watch Backend Logs in Real-time
```bash
docker-compose logs -f backend
```

### Restart Only Backend Service
```bash
docker-compose restart backend
```

### Check Container Resource Usage
```bash
docker stats
```

### Inspect Container Configuration
```bash
docker inspect ecommerce_backend
```

---

## 🆘 **Common Issues & Solutions**

### Issue: Port Already in Use
```bash
# Find process using port 3001 (Windows)
netstat -ano | findstr :3001

# Kill process by PID
taskkill /PID <PID_NUMBER> /F
```

### Issue: Database Connection Error
```bash
# Check if database container is running
docker ps | findstr postgres

# Restart database
docker-compose restart db

# Check database logs
docker-compose logs db
```

### Issue: Prisma Client Out of Sync
```bash
# Regenerate Prisma Client
docker exec -it ecommerce_backend npx prisma generate
```

### Issue: Migration Failed
```bash
# Reset migrations and database (⚠️ DANGER)
docker exec -it ecommerce_backend npx prisma migrate reset

# Then run migrations again
docker exec -it ecommerce_backend npx prisma migrate dev
```

---

**Last Updated:** December 2024
**Platform:** Windows with Docker Desktop
