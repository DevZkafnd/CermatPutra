/**
 * Helper Script: Membuat Test User untuk Playwright Testing
 * 
 * Script ini hanya perlu dijalankan SEKALI untuk membuat akun testing.
 * Setelah akun dibuat, kredensial disimpan di .env.test
 * 
 * USAGE:
 *   npx ts-node tests/helpers/create-test-user.ts
 */

import * as dotenv from 'dotenv';
import * as path from 'path';

// Load .env.test
dotenv.config({ path: path.resolve(__dirname, '../../.env.test') });

const API_URL = 'http://localhost:3001/api/v1';

const TEST_USER = {
  nama: 'Test User Playwright',
  email: process.env.TEST_USER_EMAIL || 'test.user@cermatputra.com',
  kata_sandi: process.env.TEST_USER_PASSWORD || 'TestPassword123!',
  nomor_telepon: '081234567899'
};

async function createTestUser() {
  console.log('🔧 Membuat test user untuk Playwright...\n');
  console.log(`Email: ${TEST_USER.email}`);
  console.log('Password: [hidden for security]\n');

  try {
    // Coba login dulu untuk cek apakah user sudah ada
    const loginResponse = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: TEST_USER.email,
        kata_sandi: TEST_USER.kata_sandi
      })
    });

    if (loginResponse.ok) {
      console.log('✅ Test user sudah ada dan dapat login.');
      console.log('   Tidak perlu membuat user baru.\n');
      return;
    }

    // Jika login gagal, coba register
    console.log('⚠️  Test user belum ada, membuat user baru...\n');

    const registerResponse = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(TEST_USER)
    });

    const registerData = await registerResponse.json();

    if (!registerResponse.ok) {
      if (registerData.message?.includes('email') && registerData.message?.includes('sudah')) {
        console.log('✅ Test user sudah terdaftar (email sudah digunakan).\n');
        return;
      }
      
      throw new Error(`Register failed: ${registerData.message || 'Unknown error'}`);
    }

    console.log('✅ Test user berhasil dibuat!\n');
    console.log('CREDENTIALS (simpan di .env.test):');
    console.log(`  TEST_USER_EMAIL=${TEST_USER.email}`);
    console.log(`  TEST_USER_PASSWORD=${TEST_USER.kata_sandi}`);
    console.log('\n⚠️  JANGAN commit kredensial ini ke Git!\n');

  } catch (error: any) {
    console.error('❌ Error:', error.message);
    console.error('\nTROUBLESHOOTING:');
    console.error('1. Pastikan backend berjalan di http://localhost:3001');
    console.error('2. Pastikan database terkoneksi');
    console.error('3. Cek log backend untuk detail error\n');
    process.exit(1);
  }
}

createTestUser();
