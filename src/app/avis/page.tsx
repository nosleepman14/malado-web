import type { Metadata } from 'next';
import { PublicReviewClient } from '@/components/avis/PublicReviewClient';

export const metadata: Metadata = {
  title: 'Donner votre avis | MALADO',
  description:
    'Partagez votre expérience avec la Maison Malado Dakar — montres, sacs et maroquinerie artisanale.',
};

interface AvisPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function readParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return val ?? '';
}

export default async function AvisPage({ searchParams }: AvisPageProps) {
  const sp = await searchParams;
  const commandeId = readParam(sp.commande) || undefined;
  const orderNumber = readParam(sp.order) || undefined;

  return (
    <div className="container-x py-12 sm:py-16 max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <span className="eyebrow">Maison Malado · Dakar</span>
        <h1 className="display text-4xl sm:text-5xl">Votre avis compte</h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Que vous ayez commandé en ligne ou visité notre boutique, votre retour
          nous aide à sublimer chaque création.
        </p>
      </div>

      <PublicReviewClient commandeId={commandeId} orderNumber={orderNumber} />
    </div>
  );
}
