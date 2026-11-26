import { Compass, MessageCircle, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { MALADO_OFFICIAL_CONTACTS } from '@/components/storefront/Footer';
import { buildWhatsappUrl } from '@/lib/whatsapp';

export default function NotFoundPage() {
  const whatsappHref = buildWhatsappUrl(
    '221770806555',
    'Bonjour MALADO, je recherche une pièce sur votre boutique.',
  );

  return (
    <div className="container-x py-16 sm:py-24 max-w-2xl mx-auto">
      <div className="card p-8 sm:p-12 text-center space-y-5">
        <Compass className="h-10 w-10 text-[var(--gold)] mx-auto" />
        <span className="eyebrow">Maison Malado · 404</span>
        <h1 className="display text-4xl sm:text-5xl">
          Pièce ou page introuvable
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
          La création que vous recherchez n’est plus exposée à cette adresse.
          Explorez nos collections ou contactez notre salon à{' '}
          {MALADO_OFFICIAL_CONTACTS.address}.
        </p>

        <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
          <Link href="/boutique" className="btn-primary text-xs">
            <ShoppingBag className="h-4 w-4" />
            <span>Explorer la boutique</span>
          </Link>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost text-xs"
          >
            <MessageCircle className="h-4 w-4 text-[var(--wa)]" />
            <span>Demander sur WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
