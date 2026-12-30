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
    <footer className="border-t border-[var(--border)] bg-[var(--bg-elev)] pt-6 pb-24 md:pt-10 md:pb-8">
      {/* Compact App-First Mobile Footer */}
      <div className="container-x md:hidden space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative h-8 w-8 shrink-0 rounded-full overflow-hidden border border-[var(--border-strong)]">
              <Image
                src="/brand/logo.png"
                alt={settings.storeName}
                fill
                sizes="32px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="font-serif text-base tracking-[0.12em] truncate">
                {settings.storeName}
              </div>
              <div className="text-[10px] text-[var(--ink-soft)] truncate">
                {settings.pickupAddress || MALADO_OFFICIAL_CONTACTS.address}
              </div>
            </div>
          </div>

          <a
            href={buildWhatsappUrl(
              settings.whatsappPhone,
              `Bonjour ${settings.storeName}, je souhaite échanger avec la conciergerie.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost !py-1.5 !px-3 text-xs shrink-0"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[var(--wa)]" />
            <span>WhatsApp</span>
          </a>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border)] text-[11px] text-[var(--ink-soft)]">
          <span>
            © {new Date().getFullYear()} {settings.storeName} · {settings.currency}
          </span>
          <div className="flex items-center gap-3">
            <a
              href={MALADO_OFFICIAL_CONTACTS.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--gold)]"
            >
              Instagram
            </a>
            <a
              href={MALADO_OFFICIAL_CONTACTS.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--gold)]"
            >
              Facebook
            </a>
          </div>
        </div>
      </div>

      {/* Streamlined Desktop Marketplace Footer (3 columns) */}
      <div className="hidden md:block">
        <div className="container-x grid grid-cols-3 gap-10">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="relative h-9 w-9 rounded-full overflow-hidden border border-[var(--border-strong)]">
                <Image
                  src="/brand/logo.png"
                  alt={settings.storeName}
                  fill
                  sizes="36px"
                  className="object-cover"
                />
              </div>
              <div>
                <div className="font-serif text-xl tracking-[0.14em]">
                  {settings.storeName}
                </div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-[var(--gold)]">
                  Dakar · Marketplace
                </div>
              </div>
            </div>

            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              Maroquinerie artisanale, haute horlogerie et coffrets sur-mesure à Dakar et pour la diaspora.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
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
          </div>

          <div>
            <h4 className="eyebrow">Collections</h4>
            <ul className="mt-3 space-y-2 text-xs text-[var(--ink-muted)]">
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
              <li>
                <Link href="/avis" className="hover:text-[var(--gold)] transition-colors">
                  Avis vérifiés clients
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="eyebrow">Salon &amp; Conciergerie</h4>
            <ul className="mt-3 space-y-2 text-xs text-[var(--ink-muted)]">
              <li className="flex items-start gap-2">
                <MapPin className="h-3.5 w-3.5 text-[var(--gold)] shrink-0 mt-0.5" />
                <span>{settings.pickupAddress || MALADO_OFFICIAL_CONTACTS.address}</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="h-3.5 w-3.5 text-[var(--gold)] shrink-0 mt-0.5" />
                <span>{settings.pickupHours}</span>
              </li>
              <li className="flex items-start gap-2">
                <Phone className="h-3.5 w-3.5 text-[var(--gold)] shrink-0 mt-0.5" />
                <a
                  href={`tel:+${settings.whatsappPhone.replace(/\D/g, '') || '221770806555'}`}
                  className="hover:text-[var(--gold)] transition-colors"
                >
                  {MALADO_OFFICIAL_CONTACTS.phoneDisplay}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="h-3.5 w-3.5 text-[var(--gold)] shrink-0 mt-0.5" />
                <a
                  href={`mailto:${settings.supportEmail || MALADO_OFFICIAL_CONTACTS.email}`}
                  className="hover:text-[var(--gold)] transition-colors"
                >
                  {settings.supportEmail || MALADO_OFFICIAL_CONTACTS.email}
                </a>
              </li>
            </ul>
            <a
              href={buildWhatsappUrl(
                settings.whatsappPhone,
                `Bonjour ${settings.storeName}, je souhaite échanger avec la conciergerie.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost mt-3 !py-1.5 !px-3.5 text-xs"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[var(--wa)]" />
              <span>Écrire sur WhatsApp</span>
            </a>
          </div>
        </div>

        <div className="container-x mt-8 pt-5 border-t border-[var(--border)] flex items-center justify-between gap-3 text-xs text-[var(--ink-soft)]">
          <p>
            © {new Date().getFullYear()} {settings.storeName}. Tous droits réservés.
          </p>
          <p>Wave · Orange Money · Mixx by Yas · Carte bancaire · {settings.currency}</p>
        </div>
      </div>
    </footer>
  );
}
