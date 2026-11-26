'use client';

import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { buildWhatsappUrl } from '@/lib/whatsapp';

export const MALADO_OFFICIAL_CONTACTS = {
  instagramUrl: 'https://www.instagram.com/malado__/',
  facebookUrl: 'https://www.facebook.com/maladojewelery',
  siteUrl: 'https://malado.fr',
  phoneDisplay: '+221 77 080 65 55',
  email: 'contact@malado.fr',
  address: 'Amitié – Résidence Lavande Sablux, Dakar',
} as const;

export function Footer() {
  const { settings, collections } = useStorefront();

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg-elev)] pt-12 pb-24 md:pt-14 md:pb-10">
      <div className="container-x grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-3">
            <div className="relative h-10 w-10 rounded-full overflow-hidden border border-[var(--border-strong)]">
              <Image
                src="/brand/logo.png"
                alt={settings.storeName}
                fill
                sizes="40px"
                className="object-cover"
              />
            </div>
            <div>
              <div className="font-serif text-xl tracking-[0.14em]">
                {settings.storeName}
              </div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-[var(--gold)]">
                Maison d’Horlogerie
              </div>
            </div>
          </div>

          <p className="mt-4 text-sm text-[var(--ink-muted)] leading-relaxed">
            {settings.tagline?.trim() || 'Le temps, à l’africaine.'} Née à Dakar,
            Malado unit la précision horlogère, le cuir artisanal et l’élégance
            ouest-africaine.
          </p>
          <p className="mt-2 text-xs italic text-[var(--ink-soft)]">
            « Malado = chanceux(se) en poular »
          </p>
        </div>

        <div>
          <h4 className="eyebrow">Navigation</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-[var(--ink-muted)]">
            <li>
              <Link href="/boutique" className="hover:text-[var(--gold)] transition-colors">
                Toute la boutique
              </Link>
            </li>
            <li>
              <Link href="/coffret" className="hover:text-[var(--gold)] transition-colors">
                Coffrets &amp; Composer sur mesure
              </Link>
            </li>
            <li>
              <Link href="/atelier" className="hover:text-[var(--gold)] transition-colors">
                Atelier 3D Malado Fusion
              </Link>
            </li>
            <li>
              <Link href="/checkout" className="hover:text-[var(--gold)] transition-colors">
                Finaliser une commande
              </Link>
            </li>
            <li>
              <Link href="/compte" className="hover:text-[var(--gold)] transition-colors">
                Mon Compte &amp; Cercle Fidélité
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="eyebrow">Collections</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-[var(--ink-muted)]">
            {collections.length > 0 ? (
              collections.slice(0, 5).map((col) => (
                <li key={col.id}>
                  <Link
                    href={`/boutique?collection=${col.slug}`}
                    className="hover:text-[var(--gold)] transition-colors"
                  >
                    {col.nom}
                  </Link>
                </li>
              ))
            ) : (
              <li>
                <Link href="/boutique" className="hover:text-[var(--gold)]">
                  Découvrir le catalogue
                </Link>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h4 className="eyebrow">Salon &amp; Conciergerie</h4>
          <ul className="mt-4 space-y-3 text-sm text-[var(--ink-muted)]">
            <li className="flex items-start gap-2.5">
              <MapPin className="h-4 w-4 text-[var(--gold)] shrink-0 mt-0.5" />
              <span>{settings.pickupAddress}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="h-4 w-4 text-[var(--gold)] shrink-0 mt-0.5" />
              <span>{settings.pickupHours}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone className="h-4 w-4 text-[var(--gold)] shrink-0 mt-0.5" />
              <a
                href={`tel:+${settings.whatsappPhone.replace(/\D/g, '') || '221770806555'}`}
                className="hover:text-[var(--gold)] transition-colors"
              >
                {MALADO_OFFICIAL_CONTACTS.phoneDisplay}
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="h-4 w-4 text-[var(--gold)] shrink-0 mt-0.5" />
              <a
                href={`mailto:${settings.supportEmail || MALADO_OFFICIAL_CONTACTS.email}`}
                className="hover:text-[var(--gold)] transition-colors"
              >
                {settings.supportEmail || MALADO_OFFICIAL_CONTACTS.email}
              </a>
            </li>
          </ul>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <a
              href={MALADO_OFFICIAL_CONTACTS.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram officiel Malado (@malado__)"
              className="chip text-xs"
            >
              <span>Instagram</span>
              <ExternalLink className="h-3 w-3 text-[var(--gold)]" />
            </a>
            <a
              href={MALADO_OFFICIAL_CONTACTS.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook officiel Malado (maladojewelery)"
              className="chip text-xs"
            >
              <span>Facebook</span>
              <ExternalLink className="h-3 w-3 text-[var(--gold)]" />
            </a>
          </div>

          <a
            href={buildWhatsappUrl(
              settings.whatsappPhone,
              `Bonjour ${settings.storeName}, je souhaite échanger avec la conciergerie.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost mt-3 !py-2 !px-4 text-xs"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[var(--wa)]" />
            <span>Écrire sur WhatsApp</span>
          </a>
        </div>
      </div>

      <div className="container-x mt-12 pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--ink-soft)]">
        <p>
          © {new Date().getFullYear()} {settings.storeName}. Tous droits réservés.
        </p>
        <p>Dakar · Paris · New York · Devise {settings.currency}</p>
      </div>
    </footer>
  );
}
