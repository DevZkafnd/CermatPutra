// frontend/app/layout.tsx
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import RootClientLayout from './RootClientLayout';
import Providers from './Providers';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Cermat Putra - Toko Elektronik Terpercaya',
  description: 'Cermat Putra menyediakan berbagai alat elektronik berkualitas dengan harga terjangkau',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="id">
      <body className={inter.className}>
        <Providers>
          <RootClientLayout>{children}</RootClientLayout>
        </Providers>
      </body>
    </html>
  );
}