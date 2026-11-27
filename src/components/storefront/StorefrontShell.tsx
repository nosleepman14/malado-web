'use client';

import { useEffect } from 'react';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { FloatingCartOrb } from '@/components/storefront/FloatingCartOrb';
import { Footer } from '@/components/storefront/Footer';
import { Header } from '@/components/storefront/Header';
import { MobileBottomNav } from '@/components/storefront/MobileBottomNav';
import { WelcomeOverlay } from '@/components/storefront/WelcomeOverlay';
import { WhatsAppFab } from '@/components/storefront/WhatsAppFab';
import { rehydrateCustomerSession } from '@/lib/api/client';
import { applyThemeToDocument, useThemeStore } from '@/stores/useThemeStore';

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    void rehydrateCustomerSession();
  }, []);

  return (
    <>
      <div className="grain" aria-hidden="true" />
      <WelcomeOverlay />
      <Header />
      <main className="min-h-[calc(100vh-140px)]">{children}</main>
      <Footer />
      <CartDrawer />
      <FloatingCartOrb />
      <WhatsAppFab />
      <MobileBottomNav />
    </>
  );
}
