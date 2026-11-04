// frontend/app/Providers.tsx
'use client';

import { AuthProvider } from '@/context/AuthContext';
import { KeranjangProvider } from '@/context/KeranjangContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { CategoryNavProvider } from '@/context/CategoryNavContext';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <KeranjangProvider>
        <WishlistProvider>
          <CategoryNavProvider>
            {children}
          </CategoryNavProvider>
        </WishlistProvider>
      </KeranjangProvider>
    </AuthProvider>
  );
}