/**
 * Helper Script: Membuat Test User untuk Playwright Testing
 * 
 * Script ini hanya perlu dijalankan SEKALI untuk membuat akun testing.
 * Setelah akun dibuat, kredensial disimpan di .env.test
 * 
 * USAGE:
 *   node tests/helpers/create-test-user.js
 */

const https = require('http');

const API_URL = 'http://localhost:3001/api/v1';

// Baca dari .env.test atau gunakan default
const TEST_USER = {
  nama: 'Test User Playwright',
  email: 'test.user@cermatputra.com',
  kata_sandi: 'TestPassword123!',
  nomor_telepon: '081234567899'
};

async function makeRequest(url, method, data) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function createTestUser() {
  console.log('🔧 Membuat test user untuk Playwright...\n');
  console.log(`Email: ${TEST_USER.email}`);
  console.log('Password: [hidden for security]\n');

  try {
    // Coba login dulu untuk cek apakah user sudah ada
    const loginResult = await makeRequest(`${API_URL}/auth/login`, 'POST', {
      email: TEST_USER.email,
      kata_sandi: TEST_USER.kata_sandi
    });

    if (loginResult.status === 200) {
      console.log('✅ Test user sudah ada dan dapat login.');
      console.log('   Tidak perlu membuat user baru.\n');
      return;
    }

    // Jika login gagal, coba register
    console.log('⚠️  Test user belum ada, membuat user baru...\n');

    const registerResult = await makeRequest(`${API_URL}/auth/register`, 'POST', TEST_USER);

    if (registerResult.status !== 201 && registerResult.status !== 200) {
      const message = registerResult.data?.message || 'Unknown error';
      if (message.includes('email') && message.includes('sudah')) {
        console.log('✅ Test user sudah terdaftar (email sudah digunakan).\n');
        return;
      }
      
      throw new Error(`Register failed: ${message}`);
    }

    console.log('✅ Test user berhasil dibuat!\n');
    console.log('CREDENTIALS (sudah ada di .env.test):');
    console.log(`  TEST_USER_EMAIL=${TEST_USER.email}`);
    console.log(`  TEST_USER_PASSWORD=${TEST_USER.kata_sandi}`);
    console.log('\n⚠️  JANGAN commit kredensial ini ke Git!\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('\nTROUBLESHOOTING:');
    console.error('1. Pastikan backend berjalan di http://localhost:3001');
    console.error('2. Pastikan database terkoneksi');
    console.error('3. Cek log backend untuk detail error\n');
    process.exit(1);
  }
}

createTestUser();
