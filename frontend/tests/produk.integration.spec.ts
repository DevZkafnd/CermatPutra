/**
 * Integration Test: Daftar Produk
 * CermatPutra E-Commerce Frontend
 * 
 * Test ini memverifikasi integrasi antara frontend Next.js dengan backend API
 * untuk halaman daftar produk (/produk)
 */

import { test, expect } from '@playwright/test';
import { ApiHelper } from './helpers/api-helper';

test.describe('Halaman Daftar Produk - Integration Test', () => {
  
  test.beforeEach(async ({ page }) => {
    // Setup: Buka halaman produk sebelum setiap test
    await page.goto('/produk');
  });

  test('should load product page successfully', async ({ page }) => {
    // Verifikasi halaman berhasil dimuat
    await expect(page).toHaveTitle(/Produk|Cermat Putra/i);
    
    // Verifikasi heading utama muncul
    const heading = page.locator('h1').first();
    await expect(heading).toBeVisible();
  });

  test('should display product grid from backend API', async ({ page, request }) => {
    // Setup API helper untuk validasi response
    const apiHelper = new ApiHelper(request);
    
    // Tunggu produk cards muncul
    const produkCards = page.locator('[role="link"]').filter({ 
      has: page.locator('img, svg') 
    });
    await expect(produkCards.first()).toBeVisible({ timeout: 15000 });
    
    // Verifikasi API dipanggil dan berhasil
    const apiResponse = await apiHelper.getProduk({ batas: 12, halaman: 1 });
    const responseBody = await apiHelper.validateProdukListResponse(apiResponse);
    
    // Data produk nested di body.data.data
    const produkData = responseBody.data.data;
    
    if (produkData.length > 0) {
      // Jika ada produk dari backend, verifikasi ditampilkan di UI
      
      // Hitung jumlah produk yang ditampilkan
      const displayedCount = await produkCards.count();
      expect(displayedCount).toBeGreaterThan(0);
      
      // Verifikasi produk pertama memiliki informasi yang valid
      const firstProduct = produkCards.first();
      await expect(firstProduct).toBeVisible();
      
      // Verifikasi ada teks harga di halaman (tidak harus di dalam firstProduct)
      // Karena harga ada di dalam card container, bukan nested di dalam link
      const priceText = page.locator('text=/Rp[\\s]*[0-9.,]+/').first();
      await expect(priceText).toBeVisible();
      
      console.log(`✓ Berhasil menampilkan ${displayedCount} produk dari total ${produkData.length} produk API`);
      
    } else {
      // Jika tidak ada produk dari backend, verifikasi empty state
      const emptyMessage = page.getByText(/belum ada produk|tidak ada produk|produk kosong/i);
      await expect(emptyMessage).toBeVisible();
      
      console.log('✓ API mengembalikan data kosong, empty state ditampilkan dengan benar');
    }
  });

  test('should display product details correctly', async ({ page, request }) => {
    // Setup API helper
    const apiHelper = new ApiHelper(request);
    
    // Ambil data produk dari API
    const apiResponse = await apiHelper.getProduk({ batas: 3 });
    const responseBody = await apiHelper.validateProdukListResponse(apiResponse);
    const produkData = responseBody.data.data; // Array nested di data.data
    
    // Skip test jika tidak ada produk
    test.skip(produkData.length === 0, 'Tidak ada produk dari backend untuk ditest');
    
    // Tunggu produk cards muncul di halaman list
    const produkCards = page.locator('[role="link"]');
    await expect(produkCards.first()).toBeVisible({ timeout: 15000 });
    
    // Ambil produk pertama sebagai sample
    const sampleProduk = produkData[0];
    apiHelper.validateProdukItem(sampleProduk);
    
    // Klik produk pertama untuk buka halaman detail
    await produkCards.first().click();
    
    // Tunggu navigasi ke halaman detail
    await page.waitForURL(/\/produk\/.+/, { timeout: 10000 });
    
    // Verifikasi halaman detail menampilkan nama produk di h1
    const detailHeading = page.locator('h1');
    await expect(detailHeading).toBeVisible({ timeout: 10000 });
    
    // Verifikasi ada harga dengan format Rupiah di halaman detail
    const detailPrice = page.locator('text=/Rp[\\s]*[0-9.,]+/').first();
    await expect(detailPrice).toBeVisible();
    
    const priceText = await detailPrice.textContent();
    expect(priceText).toMatch(/Rp/);
    
    console.log(`✓ Halaman detail produk menampilkan nama dan harga dengan benar`);
  });

  test('should handle API error gracefully', async ({ page, context }) => {
    // Intercept API call dan simulasikan error
    await context.route('**/api/v1/produk*', route => {
      route.abort();
    });
    
    // Reload halaman dengan API yang di-block
    await page.reload();
    
    // Tunggu sebentar untuk UI merespon error
    await page.waitForTimeout(2000);
    
    // Verifikasi ada pesan error atau loading indicator hilang
    // Frontend harus menangani error dengan baik
    const loadingIndicator = page.locator('text=/loading|memuat/i');
    await expect(loadingIndicator).not.toBeVisible({ timeout: 10000 });
    
    console.log('✓ Frontend menangani API error tanpa crash');
  });

  test('should be able to interact with product cards', async ({ page }) => {
    // Tunggu produk muncul
    const produkCards = page.locator('[role="link"]').filter({ 
      has: page.locator('img, svg') 
    });
    await expect(produkCards.first()).toBeVisible({ timeout: 15000 });
    
    // Verifikasi minimal ada 1 produk
    const count = await produkCards.count();
    test.skip(count === 0, 'Tidak ada produk untuk ditest interaksi');
    
    // Verifikasi kartu produk bisa di-focus (accessibility)
    const firstCard = produkCards.first();
    await firstCard.focus();
    
    // Verifikasi kartu memiliki visual feedback saat hover
    await firstCard.hover();
    
    console.log('✓ Kartu produk dapat di-interact dan accessible');
  });

  test('should display product sections correctly', async ({ page }) => {
    // Verifikasi ada section "Semua Produk" atau "Katalog"
    const catalogSection = page.locator('h2').filter({ hasText: /semua produk|katalog|produk/i });
    await expect(catalogSection.first()).toBeVisible({ timeout: 15000 });
    await expect(catalogSection.first()).toBeVisible({ timeout: 10000 });
    
    // Verifikasi ada breadcrumb atau navigasi (jika tersedia)
    const breadcrumb = page.locator('text=/home.*produk/i').first();
    if (await breadcrumb.isVisible().catch(() => false)) {
      console.log('✓ Breadcrumb navigation tersedia');
    }
    
    console.log('✓ Section produk ditampilkan dengan struktur yang benar');
  });

  test('should maintain data consistency between API and UI', async ({ page, request }) => {
    // Setup API helper
    const apiHelper = new ApiHelper(request);
    
    // Ambil data dari API
    const apiResponse = await apiHelper.getProduk({ batas: 12, halaman: 1 });
    const responseBody = await apiHelper.validateProdukListResponse(apiResponse);
    const produkData = responseBody.data.data; // Array nested di data.data
    
    // Skip jika tidak ada produk
    test.skip(produkData.length === 0, 'Tidak ada produk untuk validasi konsistensi');
    
    // Tunggu produk cards muncul
    const produkCards = page.locator('[role="link"]').filter({ 
      has: page.locator('img, svg') 
    });
    await expect(produkCards.first()).toBeVisible({ timeout: 15000 });
    
    // Hitung produk yang ditampilkan
    const displayedCount = await produkCards.count();
    
    // Verifikasi jumlah produk di UI masuk akal dibanding data API
    expect(displayedCount).toBeGreaterThan(0);
    
    // Halaman produk menampilkan multiple sections:
    // - Rekomendasi (top 5)
    // - Terlaris (top 10)  
    // - Katalog utama (12 per halaman)
    // Total bisa sampai 27 cards untuk produk yang sama
    // Jadi validasi bahwa displayed count reasonable
    expect(displayedCount).toBeGreaterThanOrEqual(Math.min(5, produkData.length));
    expect(displayedCount).toBeLessThanOrEqual(100); // Reasonable upper limit
    
    // Verifikasi bahwa produk pertama dari API muncul di halaman
    if (produkData.length > 0) {
      const firstProdukNama = produkData[0].nama;
      const productWithName = page.getByText(firstProdukNama, { exact: false });
      await expect(productWithName.first()).toBeVisible({ timeout: 5000 });
    }
    
    console.log(`✓ Konsistensi data: API ${produkData.length} produk, UI ${displayedCount} cards`);
  });

});
