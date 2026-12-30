'use client';

import { Heart, Search, ShoppingBag, User } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { selectCartCount, useCartStore } from '@/stores/useCartStore';
import { useCustomerAuthStore } from '@/stores/useCustomerAuthStore';
import { useWishlistStore } from '@/stores/useWishlistStore';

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
  const wishlistIds = useWishlistStore((s) => s.productIds);
  const [searchTerm, setSearchTerm] = useState('');

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const count = mounted ? selectCartCount(items) : 0;
  const wishlistCount = mounted ? wishlistIds.length : 0;
  const displayName = mounted ? user?.profile?.firstName : null;
  const storeName = settings.storeName?.trim() || 'MALADO';
  const showSearchBar =
    pathname === '/' ||
    pathname.startsWith('/boutique') ||
    pathname.startsWith('/produit');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    router.push(q ? `/boutique?search=${encodeURIComponent(q)}` : '/boutique');
  };

  return (
    <header className="sticky top-0 z-40 w-full overflow-x-clip border-b border-[var(--border)] bg-[var(--bg)]/92 backdrop-blur-xl">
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

          {/* Desktop Search Bar (Accueil, Boutique & Produits uniquement) */}
          {showSearchBar && (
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
                className="w-full rounded-full border border-[var(--border-strong)] bg-[var(--surface)] pl-10 pr-4 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)] focus:outline-none focus:border-[var(--gold)]"
              />
            </form>
          )}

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
            <Link
              href="/?tab=FAVORITES"
              aria-label={`Mes favoris (${wishlistCount})`}
              className="relative inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--gold)] text-[var(--ink)] transition-colors shrink-0"
            >
              <Heart
                className={`h-4 w-4 ${
                  wishlistCount > 0
                    ? 'fill-[var(--gold)] text-[var(--gold)]'
                    : 'text-[var(--ink-muted)]'
                }`}
              />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--gold)] px-1 text-[10px] font-bold text-[var(--gold-ink)]">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              href="/compte"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--gold)] px-3 py-2 text-xs font-medium text-[var(--ink)] transition-colors"
              aria-label="Mon compte et paramètres"
            >
              <User className="h-3.5 w-3.5 text-[var(--gold)]" />
              <span>{displayName ? displayName : 'Paramètres'}</span>
            </Link>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="relative inline-flex items-center gap-2 rounded-full bg-[var(--gold)] hover:opacity-90 px-3 sm:px-4 py-2 text-xs font-semibold text-[var(--gold-ink)] shadow-sm transition-opacity cursor-pointer shrink-0"
              aria-label={`Ouvrir le panier (${count} article${count > 1 ? 's' : ''})`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Panier</span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--gold-ink)] px-1.5 text-[11px] font-bold text-[var(--gold)]">
                {count}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Search Row (Accueil, Boutique & Produits uniquement) */}
        {showSearchBar && (
          <form
            onSubmit={handleSearchSubmit}
            className="flex lg:hidden items-center"
            role="search"
          >
            <div className="relative w-full">
              <Search className="h-4 w-4 text-[var(--ink-soft)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Rechercher sac, montre, coffret..."
                aria-label="Rechercher un produit"
                className="w-full rounded-full border border-[var(--border-strong)] bg-[var(--surface)] pl-10 pr-4 py-2 text-base sm:text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)] focus:outline-none focus:border-[var(--gold)]"
              />
            </div>
          </form>
        )}
      </div>
    </header>
  );
}
