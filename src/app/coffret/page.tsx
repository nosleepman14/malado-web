import type { Metadata } from 'next';
import { CoffretBuilderClient } from '@/components/coffret/CoffretBuilderClient';
import {
  fetchCoffretsServer,
  fetchProductsServer,
} from '@/lib/api/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Coffrets Prestige & Sur Mesure',
  description:
    'Composez votre coffret cadeau horloger Malado avec remises automatiques et écrin personnalisé.',
};

export default async function CoffretPage() {
  const [coffrets, productsRes] = await Promise.all([
    fetchCoffretsServer(),
    fetchProductsServer({ limit: 100, estDisponible: 'true' }),
  ]);

  return (
    <CoffretBuilderClient
      coffrets={coffrets}
      products={productsRes.items}
    />
  );
}
