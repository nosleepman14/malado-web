import type { Metadata } from 'next';
import { AtelierClient } from '@/components/atelier/AtelierClient';
import { fetchProductsServer } from '@/lib/api/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Atelier 3D Sur Mesure — Maroquinerie & Gravure Horlogère',
  description:
    'Personnalisez votre sac Malado en 3D (cuir grainé, lisse, croco, bouclerie et monogramme à chaud) ou gravez votre nom au dos de votre montre.',
};

export default async function AtelierPage() {
  const [bagsRes, maroqRes, watchesRes] = await Promise.all([
    fetchProductsServer({
      type: 'SAC',
      limit: 24,
      estDisponible: 'true',
    }),
    fetchProductsServer({
      type: 'MAROQUINERIE',
      limit: 12,
      estDisponible: 'true',
    }),
    fetchProductsServer({
      type: 'MONTRE',
      limit: 24,
      estDisponible: 'true',
    }),
  ]);

  const bags = [...bagsRes.items, ...maroqRes.items];
  const watches = watchesRes.items;

  return <AtelierClient bags={bags} watches={watches} />;
}
