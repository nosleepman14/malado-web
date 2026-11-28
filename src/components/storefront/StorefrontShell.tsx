'use client';

import { useEffect } from 'react';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { FloatingCartOrb } from '@/components/storefront/FloatingCartOrb';
import { Footer } from '@/components/storefront/Footer';
import { Header } from '@/components/storefront/Header';
import { MobileBottomNav } from '@/components/storefront/MobileBottomNav';
import { WelcomeOverlay } from '@/components/storefront/WelcomeOverlay';
import { WhatsAppFab } from '@/components/storefront/WhatsAppFab';
import { rehydrateCustomerSession, storefrontApi } from '@/lib/api/client';
import { selectCartSubtotal, useCartStore } from '@/stores/useCartStore';
import { useCustomerAuthStore } from '@/stores/useCustomerAuthStore';
import { applyThemeToDocument, useThemeStore } from '@/stores/useThemeStore';

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  const theme = useThemeStore((s) => s.theme);
  const items = useCartStore((s) => s.items);
  const sessionKey = useCartStore((s) => s.sessionKey);
  const user = useCustomerAuthStore((s) => s.user);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    void rehydrateCustomerSession();
  }, []);

  useEffect(() => {
    if (!sessionKey) return;
    if (!user && items.length > 0) return;
    const timer = window.setTimeout(() => {
      void storefrontApi
        .syncCart({
          sessionKey,
          items: items.map((item) => ({
            nom: item.nom,
            quantite: item.quantite,
            unitPrice: item.unitPrice,
          })),
          subtotalAmount: selectCartSubtotal(items),
        })
        .catch(() => undefined);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [items, sessionKey, user]);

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
