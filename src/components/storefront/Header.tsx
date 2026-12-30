'use client';

import {
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  User,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { ThemeSwitcher } from '@/components/storefront/ThemeSwitcher';
import { selectCartCount, useCartStore } from '@/stores/useCartStore';
import { useCustomerAuthStore } from '@/stores/useCustomerAuthStore';

const emptySubscribe = () => () => {};

const NAV_LINKS = [
  { href: '/boutique', label: 'Boutique' },
  { href: '/coffret', label: 'Coffrets' },
  { href: '/atelier', label: 'Atelier 3D' },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { settings } = useStorefront();
  const items = useCartStore((s) => s.items);
  const setDrawerOpen = useCartStore((s) => s.setDrawerOpen);
  const user = useCustomerAuthStore((s) => s.user);
  const [searchTerm, setSearchTerm] = useState('');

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
      ? 'Livraison Dakar 24h, régions & Diaspora'
      : 'Service conciergerie sur rendez-vous',
    'Wave · Orange Money · Mixx by Yas · Carte bancaire',
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    router.push(q ? `/boutique?search=${encodeURIComponent(q)}` : '/boutique');
  };

  return (
    <header className="sticky top-0 z-40 w-full overflow-x-clip border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-xl">
      <div className="border-b border-[var(--border)] bg-[var(--bg-elev)]/90 py-1 overflow-hidden text-[10px] sm:text-[11px] tracking-[0.16em] uppercase text-[var(--ink-muted)]">
        <div className="marquee-track flex items-center gap-10 whitespace-nowrap">
          {[...tickerItems, ...tickerItems].map((text, idx) => (
            <span key={`${idx}-${text}`} className="inline-flex items-center gap-3">
              <Sparkles className="h-3 w-3 text-[var(--gold)]" />
              <span>{text}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="container-x py-2.5 sm:py-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
            <div className="relative h-8 w-8 sm:h-9 sm:w-9 shrink-0 rounded-full overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-elev)]">
              <Image
                src="/brand/logo.png"
                alt={storeName}
                fill
                sizes="36px"
                className="object-cover"
              />
            </div>
            <div className="leading-none">
              <span className="block font-serif text-lg sm:text-2xl tracking-[0.12em] text-[var(--ink)] group-hover:text-[var(--gold)] transition-colors">
                {storeName}
              </span>
              <span className="hidden sm:block text-[10px] uppercase tracking-[0.22em] text-[var(--ink-soft)] mt-0.5">
                Dakar · Marketplace
              </span>
            </div>
          </Link>

          {/* Desktop Search-First Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden lg:flex flex-1 max-w-md items-center relative mx-2"
            role="search"
          >
            <Search className="h-4 w-4 text-[var(--ink-soft)] absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Rechercher un sac, une montre, un coffret..."
              aria-label="Rechercher un produit"
              className="w-full rounded-full border border-[var(--border-strong)] bg-[var(--surface)] pl-10 pr-20 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--ink-soft)] focus:outline-none focus:border-[var(--gold)]"
            />
            <button
              type="submit"
              className="absolute right-1.5 rounded-full bg-[var(--gold)] px-3 py-1 text-[11px] font-semibold text-[var(--gold-ink)] hover:opacity-90 transition-opacity cursor-pointer"
            >
              Chercher
            </button>
          </form>

          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-5 shrink-0"
          >
            {NAV_LINKS.map((link) => {
              const active = pathname.startsWith(link.href);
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

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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

        {/* Mobile & Tablet Search-First Row */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex lg:hidden items-center gap-2"
          role="search"
        >
          <div className="relative flex-1">
            <Search className="h-3.5 w-3.5 text-[var(--ink-soft)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Rechercher sac, montre, coffret..."
              aria-label="Rechercher un produit"
              className="w-full rounded-full border border-[var(--border-strong)] bg-[var(--surface)] pl-9 pr-4 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--ink-soft)] focus:outline-none focus:border-[var(--gold)]"
            />
          </div>
          <Link
            href="/boutique"
            aria-label="Filtres avancés du catalogue"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--gold)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--gold)]" />
          </Link>
        </form>
      </div>
    </header>
  );
}
