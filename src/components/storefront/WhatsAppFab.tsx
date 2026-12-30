'use client';

import { MessageCircle } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { buildWhatsappUrl } from '@/lib/whatsapp';

export function WhatsAppFab() {
  const pathname = usePathname();
  const { settings } = useStorefront();
  const href = buildWhatsappUrl(
    settings.whatsappPhone,
    `Bonjour ${settings.storeName?.trim() || 'MALADO'}, je souhaite parler à un conseiller.`,
  );

  if (pathname.startsWith('/checkout') || pathname.startsWith('/atelier')) {
    return null;
  }

  const hasMobileStickyBar =
    pathname.startsWith('/produit/') || pathname.startsWith('/coffret');
  const hideOnMobile =
    pathname.startsWith('/compte') || pathname.startsWith('/boutique');

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Contacter la conciergerie Malado sur WhatsApp"
      className={`fixed ${
        hasMobileStickyBar
          ? 'bottom-[132px] lg:bottom-6'
          : 'bottom-[76px] md:bottom-6'
      } ${hideOnMobile ? 'hidden md:inline-flex' : 'inline-flex'} right-3.5 md:right-6 z-40 btn-wa wa-pulse shadow-lg !px-3.5 md:!px-5`}
    >
      <MessageCircle className="h-4 w-4" />
      <span className="hidden sm:inline">Conciergerie</span>
    </a>
  );
}
