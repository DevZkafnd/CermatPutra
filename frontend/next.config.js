/** @type {import('next').NextConfig} */
const nextConfig = {
  // Konfigurasi untuk Docker
  output: 'standalone',
  
  // Image optimization
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/zd0t6gxi/**',
      },
    ],
  },
  
  // Webpack config (jika diperlukan)
  webpack: (config) => {
    return config;
  },
};

module.exports = nextConfig;
