import type { Metadata } from 'next';
import { AtelierClient } from '@/components/atelier/AtelierClient';
import { fetchProductsServer } from '@/lib/api/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Atelier 3D Malado Fusion',
  description:
    'Visualisez et configurez votre montre Malado Fusion en 3D : cadran, boîtier, bracelet et gravure.',
};

export default async function AtelierPage() {
  const watchesRes = await fetchProductsServer({
    type: 'MONTRE',
    limit: 20,
    estDisponible: 'true',
  });

  const fallbackRes =
    watchesRes.items.length > 0
      ? watchesRes
      : await fetchProductsServer({ limit: 20, estDisponible: 'true' });

  return <AtelierClient products={fallbackRes.items} />;
}
