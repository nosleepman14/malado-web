'use client';

import {
  Menu,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { ThemeSwitcher } from '@/components/storefront/ThemeSwitcher';
import { selectCartCount, useCartStore } from '@/stores/useCartStore';
import { useCustomerAuthStore } from '@/stores/useCustomerAuthStore';

const emptySubscribe = () => () => {};

const NAV_LINKS = [
  { href: '/', label: 'Accueil' },
  { href: '/boutique', label: 'Boutique' },
  { href: '/coffret', label: 'Coffrets' },
  { href: '/atelier', label: 'Atelier 3D' },
];

export function Header() {
  const pathname = usePathname();
  const { settings } = useStorefront();
  const items = useCartStore((s) => s.items);
  const setDrawerOpen = useCartStore((s) => s.setDrawerOpen);
  const user = useCustomerAuthStore((s) => s.user);
  const [mobileOpen, setMobileOpen] = useState(false);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const count = mounted ? selectCartCount(items) : 0;
  const displayName = mounted ? user?.profile?.firstName : null;

  const storeName = settings.storeName?.trim() || 'MALADO';
  const tagline = settings.tagline?.trim() || 'Le temps, à l’africaine.';

  const tickerItems = [
    tagline,
    settings.pickupEnabled
      ? `Retrait gratuit · ${settings.pickupAddress}`
      : 'Pièces authentifiées par la Maison Malado',
    settings.deliveryEnabled
      ? 'Livraison Dakar, régions & Diaspora'
      : 'Service conciergerie sur rendez-vous',
    'Wave · Orange Money · Mixx by Yas · Carte bancaire',
  ];

  return (
    <header className="sticky top-0 z-40 w-full overflow-x-clip border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-xl">
      <div className="border-b border-[var(--border)] bg-[var(--bg-elev)]/90 py-1.5 overflow-hidden text-[11px] tracking-[0.16em] uppercase text-[var(--ink-muted)]">
        <div className="marquee-track flex items-center gap-10 whitespace-nowrap">
          {[...tickerItems, ...tickerItems].map((text, idx) => (
            <span key={`${idx}-${text}`} className="inline-flex items-center gap-3">
              <Sparkles className="h-3 w-3 text-[var(--gold)]" />
              <span>{text}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="container-x h-14 sm:h-16 md:h-[74px] flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden h-9 w-9 shrink-0 rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--ink)]"
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group min-w-0">
            <div className="relative h-8 w-8 sm:h-9 sm:w-9 shrink-0 rounded-full overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-elev)]">
              <Image
                src="/brand/logo.png"
                alt={storeName}
                fill
                sizes="36px"
                className="object-cover"
              />
            </div>
            <div className="leading-none min-w-0">
              <span className="block font-serif text-lg sm:text-2xl tracking-[0.1em] sm:tracking-[0.14em] text-[var(--ink)] group-hover:text-[var(--gold)] transition-colors truncate">
                {storeName}
              </span>
              <span className="hidden sm:block text-[10px] uppercase tracking-[0.22em] text-[var(--ink-soft)] mt-0.5">
                Dakar · Haute Horlogerie
              </span>
            </div>
          </Link>
        </div>

        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_LINKS.map((link) => {
            const active =
              link.href === '/'
                ? pathname === '/'
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm tracking-wide transition-colors ${
                  active
                    ? 'text-[var(--gold)] font-medium'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <ThemeSwitcher />

          <Link
            href="/compte"
            className="hidden sm:inline-flex chip"
            aria-label="Mon compte client et fidélité"
          >
            <User className="h-3.5 w-3.5 text-[var(--gold)]" />
            <span>{displayName ? displayName : 'Compte'}</span>
          </Link>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-medium text-[var(--ink)] transition-colors cursor-pointer shrink-0"
            aria-label={`Ouvrir le panier (${count} article${count > 1 ? 's' : ''})`}
          >
            <ShoppingBag className="h-4 w-4 text-[var(--gold)]" />
            <span className="hidden sm:inline">Panier</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--gold)] px-1.5 text-[11px] font-bold text-[#0e0b08]">
              {count}
            </span>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-menu"
          className="md:hidden border-t border-[var(--border)] bg-[var(--bg-elev)] px-5 py-4 space-y-2"
        >
          {NAV_LINKS.map((link) => {
            const active =
              link.href === '/'
                ? pathname === '/'
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`block rounded-xl px-3.5 py-2.5 text-sm ${
                  active
                    ? 'bg-[var(--gold)]/15 text-[var(--gold)] font-medium'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <Link
            href="/compte"
            onClick={() => setMobileOpen(false)}
            className="block rounded-xl px-3.5 py-2.5 text-sm text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            Mon compte &amp; Fidélité
          </Link>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setDrawerOpen(true);
            }}
            className="w-full flex items-center justify-between rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--gold)]"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              <span>Ouvrir mon panier</span>
            </span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--gold)] px-1.5 text-[11px] font-bold text-[#0e0b08]">
              {count}
            </span>
          </button>
        </div>
      )}
    </header>
  );
}
