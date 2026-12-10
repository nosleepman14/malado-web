import type { Metadata } from 'next';
import { CoffretBuilderClient } from '@/components/coffret/CoffretBuilderClient';
import { fetchCoffretsServer } from '@/lib/api/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Coffrets Prestige',
  description:
    'Découvrez les coffrets cadeaux horlogers et maroquinerie composés par la Maison Malado.',
};

export default async function CoffretPage() {
  const coffrets = await fetchCoffretsServer();

  return <CoffretBuilderClient coffrets={coffrets} />;
}
