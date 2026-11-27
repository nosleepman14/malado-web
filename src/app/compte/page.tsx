import type { Metadata } from 'next';
import { AccountClient } from '@/components/compte/AccountClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Mon Compte & Fidélité',
  description:
    'Consultez vos commandes Malado, votre solde de points Cercle Malado et vos préférences de livraison.',
  robots: { index: false, follow: false },
};

export default function ComptePage() {
  return <AccountClient />;
}
