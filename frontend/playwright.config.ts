import { defineConfig, devices } from '@playwright/test';

/**
 * Konfigurasi Playwright untuk Integration Testing
 * Frontend CermatPutra - Next.js 14 App Router
 * 
 * Dokumentasi: https://playwright.dev/docs/test-configuration
 * 
 * ENVIRONMENT VARIABLES:
 * Playwright otomatis membaca file .env, .env.local, dan .env.test
 * Tidak perlu package dotenv tambahan.
 */

// Environment variables untuk testing
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001/api/v1';

export default defineConfig({
  // Direktori tempat file test berada
  testDir: './tests',
  
  // Pola file test yang akan dijalankan
  testMatch: '**/*.spec.ts',
  
  // Jalankan test secara paralel
  fullyParallel: true,
  
  // Fail build jika ada test yang tidak sengaja di-commit dengan .only
  forbidOnly: !!process.env.CI,
  
  // Retry test yang gagal pada CI
  retries: process.env.CI ? 2 : 0,
  
  // Jumlah worker untuk paralel testing
  workers: process.env.CI ? 1 : undefined,
  
  // Reporter yang digunakan
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
  ],
  
  // Konfigurasi global untuk semua test
  use: {
    // Base URL untuk navigasi
    baseURL: FRONTEND_URL,
    
    // Screenshot hanya ketika test gagal
    screenshot: 'only-on-failure',
    
    // Video hanya ketika test gagal
    video: 'retain-on-failure',
    
    // Trace hanya ketika test gagal (untuk debugging)
    trace: 'retain-on-failure',
    
    // Timeout untuk action (klik, ketik, dll)
    actionTimeout: 10000,
    
    // Timeout untuk navigasi
    navigationTimeout: 30000,
  },
  
  // Timeout global untuk setiap test
  timeout: 60000,
  
  // Timeout untuk expect assertions
  expect: {
    timeout: 10000,
  },
  
  // Konfigurasi projects (browser yang digunakan)
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  
  // Web server yang akan dijalankan sebelum test dimulai
  webServer: {
    command: 'npm run dev',
    url: FRONTEND_URL,
    timeout: 120000,
    reuseExistingServer: !process.env.CI, // Gunakan server yang sudah berjalan di local
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
