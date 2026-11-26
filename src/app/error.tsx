'use client';

import { Compass, MessageCircle, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { MALADO_OFFICIAL_CONTACTS } from '@/components/storefront/Footer';
import { buildWhatsappUrl } from '@/lib/whatsapp';

export default function GlobalRouteError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const whatsappHref = buildWhatsappUrl(
    '221770806555',
    'Bonjour MALADO, je rencontre une difficulté technique sur la boutique en ligne.',
  );

  return (
    <div className="container-x py-16 sm:py-24 max-w-2xl mx-auto">
      <div className="card p-8 sm:p-12 text-center space-y-5">
        <Compass className="h-10 w-10 text-[var(--gold)] mx-auto" />
        <span className="eyebrow">Conciergerie Malado · Dakar</span>
        <h1 className="display text-3xl sm:text-5xl">
          Connexion momentanément interrompue
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
          Notre salon numérique rencontre une latence passagère. Vous pouvez
          actualiser la page ou finaliser votre sélection directement avec un
          conseiller au {MALADO_OFFICIAL_CONTACTS.phoneDisplay} (
          {MALADO_OFFICIAL_CONTACTS.address}).
        </p>

        <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="btn-primary text-xs"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Réessayer maintenant</span>
          </button>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-wa text-xs"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Conciergerie WhatsApp</span>
          </a>

          <Link href="/" className="btn-ghost text-xs">
            Retour à l’accueil
          </Link>
        </div>
      </div>
    </div>
  );
}
