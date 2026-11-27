import type { Metadata } from 'next';
import { CheckoutClient } from '@/components/checkout/CheckoutClient';
import {
  fetchLocationsTreeServer,
  fetchShippingZonesServer,
} from '@/lib/api/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Finaliser votre commande',
  description:
    'Livraison Dakar, régions du Sénégal ou Diaspora, paiement Wave, Orange Money, Mixx by Yas ou Carte.',
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const [locationsTree, shippingZones] = await Promise.all([
    fetchLocationsTreeServer(),
    fetchShippingZonesServer(),
  ]);

  return (
    <CheckoutClient
      locationsTree={locationsTree}
      shippingZones={shippingZones}
    />
  );
}
