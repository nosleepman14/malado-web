'use client';

import {
  ArrowRight,
  Box,
  Gift,
  Heart,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { ProductCard } from '@/components/storefront/ProductCard';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { TrustBar } from '@/components/storefront/TrustBar';
import { formatFcfa, getProductImage } from '@/lib/format';
import { useCartStore } from '@/stores/useCartStore';
import { useWishlistStore } from '@/stores/useWishlistStore';
import type {
  CustomerReview,
  ProductType,
  PublicCategory,
  PublicCoffret,
  PublicCollection,
  PublicProduct,
  PublicStoreSettings,
} from '@/types/storefront';

interface HomeSectionsProps {
  settings: PublicStoreSettings;
  categories: PublicCategory[];
  collections: PublicCollection[];
  products: PublicProduct[];
  totalProducts?: number;
  coffrets: PublicCoffret[];
  featuredReviews: CustomerReview[];
}

type MarketplaceTab =
  | 'ALL'
  | 'BAGS'
  | 'WATCHES'
  | 'ACCESSORIES'
  | 'ATELIER_3D'
  | 'FAVORITES';

type SortOption = 'newest' | 'price_asc' | 'price_desc';

const emptySubscribe = () => () => {};

const MARKETPLACE_TABS: Array<{
  id: MarketplaceTab;
  label: string;
  types?: ProductType[];
}> = [
  { id: 'ALL', label: 'Tout' },
  { id: 'BAGS', label: 'Sacs & Cuir', types: ['SAC', 'MAROQUINERIE'] },
  { id: 'WATCHES', label: 'Montres', types: ['MONTRE', 'BRACELET_MONTRE'] },
  {
    id: 'ACCESSORIES',
    label: 'Lunettes & Bijoux',
    types: ['LUNETTES', 'BIJOU', 'CHAUSSURES'],
  },
  { id: 'ATELIER_3D', label: 'Atelier 3D' },
  { id: 'FAVORITES', label: 'Favoris' },
];

export function HomeSections({
  settings,
  categories,
  collections,
  products,
  totalProducts,
  coffrets,
  featuredReviews,
}: HomeSectionsProps) {
  const { settings: ctxSettings } = useStorefront();
  const s = ctxSettings || settings;
  const addCoffret = useCartStore((state) => state.addCoffret);
  const wishlistIds = useWishlistStore((state) => state.productIds);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const [activeTab, setActiveTab] = useState<MarketplaceTab>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const filteredProducts = useMemo(() => {
    const tabConfig = MARKETPLACE_TABS.find((t) => t.id === activeTab);
    let list = products;

    if (activeTab === 'ATELIER_3D') {
      list = products.filter((p) => p.is3dEnabled);
    } else if (activeTab === 'FAVORITES') {
      list = products.filter((p) => wishlistIds.includes(p.id));
    } else if (tabConfig?.types) {
      list = products.filter((p) => tabConfig.types!.includes(p.type));
    }

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => a.effectivePrice - b.effectivePrice);
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => b.effectivePrice - a.effectivePrice);
    }
    return list;
  }, [activeTab, products, sortBy, wishlistIds]);

  const savedCount = mounted ? wishlistIds.length : 0;

  return (
    <div className="pb-20 md:pb-12">
      {/* 1. Sticky-adjacent Interactive Category & Sort Bar */}
      <section className="border-b border-[var(--border)] bg-[var(--bg)]">
        <div className="container-x py-3 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Rayons de la marketplace"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 max-w-full"
          >
            {MARKETPLACE_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  data-active={active}
                  className="chip shrink-0 inline-flex items-center gap-1.5"
                >
                  {tab.id === 'FAVORITES' && (
                    <Heart className="h-3 w-3 text-[var(--gold)]" />
                  )}
                  {tab.id === 'ATELIER_3D' && (
                    <Box className="h-3 w-3 text-[var(--gold)]" />
                  )}
                  <span>
                    {tab.label}
                    {tab.id === 'FAVORITES' && savedCount > 0
                      ? ` (${savedCount})`
                      : ''}
                  </span>
                </button>
              );
            })}
            <Link href="/coffret" className="chip shrink-0">
              <Gift className="h-3 w-3 text-[var(--gold)]" />
              <span>Coffrets</span>
            </Link>
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <select
              aria-label="Trier les pièces"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
            >
              <option value="newest">Nouveautés</option>
              <option value="price_asc">Prix croissant</option>
              <option value="price_desc">Prix décroissant</option>
            </select>
            <Link
              href="/boutique"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--gold)] transition-colors"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--gold)]" />
              <span>Catalogue complet</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Compact Merchandising Strip (App-First, keeps products above the fold) */}
      <section className="container-x pt-4 sm:pt-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
          <Link
            href="/boutique"
            className="lg:col-span-8 relative overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elev)] p-4 sm:p-6 flex items-center justify-between gap-4 min-h-[112px] sm:min-h-[144px] group"
          >
            <div className="relative z-10 max-w-md space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[var(--gold)] font-medium">
                <Sparkles className="h-3 w-3" />
                Maison Dakar · Livraison 24h
              </span>
              <h1 className="font-serif text-xl sm:text-3xl leading-tight text-[var(--ink)]">
                Maroquinerie &amp; Horlogerie de Dakar
              </h1>
              <p className="text-xs text-[var(--ink-muted)] hidden sm:block">
                Sacs en cuir pleine fleur, montres personnalisables et coffrets cadeaux.
              </p>
            </div>
            <div className="relative z-10 shrink-0">
              <span className="btn-primary !py-2 !px-3.5 sm:!px-5 text-xs">
                <span>Explorer</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>

          <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-2 gap-3">
            <Link
              href="/atelier"
              className="card card-hover p-3.5 sm:p-4 flex flex-col justify-between gap-2 min-h-[96px] sm:min-h-[144px]"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--gold)]/15 text-[var(--gold)]">
                  <Box className="h-4 w-4" />
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--ink-soft)]" />
              </div>
              <div>
                <div className="font-serif text-base sm:text-lg text-[var(--ink)] leading-snug">
                  Atelier 3D
                </div>
                <p className="text-[11px] text-[var(--ink-muted)] line-clamp-2">
                  Sacs sur-mesure &amp; gravure montre
                </p>
              </div>
            </Link>

            <Link
              href="/coffret"
              className="card card-hover p-3.5 sm:p-4 flex flex-col justify-between gap-2 min-h-[96px] sm:min-h-[144px]"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--gold)]/15 text-[var(--gold)]">
                  <Gift className="h-4 w-4" />
                </span>
                <span className="rounded-full bg-[var(--gold)] px-2 py-0.5 text-[10px] font-bold text-[#0e0b08]">
                  -{s.coffretThreePlusDiscount ?? 15}%
                </span>
              </div>
              <div>
                <div className="font-serif text-base sm:text-lg text-[var(--ink)] leading-snug">
                  Coffrets
                </div>
                <p className="text-[11px] text-[var(--ink-muted)] line-clamp-2">
                  Composer un coffret 3+ pièces
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Immediate Shoppable Marketplace Grid */}
      <section className="container-x pt-6 sm:pt-8">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-serif text-xl sm:text-2xl text-[var(--ink)]">
              {MARKETPLACE_TABS.find((t) => t.id === activeTab)?.label === 'Tout'
                ? 'Sélection disponible immédiatement'
                : MARKETPLACE_TABS.find((t) => t.id === activeTab)?.label}
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              {filteredProducts.length} pièce
              {filteredProducts.length > 1 ? 's' : ''} affichée
              {filteredProducts.length > 1 ? 's' : ''}
              {activeTab === 'ALL' && totalProducts && totalProducts > products.length
                ? ` sur ${totalProducts} en boutique`
                : ''}
            </p>
          </div>
          <Link
            href="/boutique"
            className="text-xs font-medium text-[var(--gold)] hover:underline inline-flex items-center gap-1 shrink-0"
          >
            <span>Tout voir</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="card p-8 text-center space-y-3">
            <p className="text-sm text-[var(--ink-muted)]">
              {activeTab === 'FAVORITES'
                ? 'Vous n’avez pas encore enregistré de favoris. Appuyez sur le cœur sur une pièce pour la retrouver ici.'
                : 'Aucune pièce disponible dans ce rayon pour le moment.'}
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('ALL')}
              className="btn-secondary text-xs cursor-pointer"
            >
              Afficher toutes les pièces
            </button>
          </div>
        )}

        <div className="mt-6 text-center">
          <Link href="/boutique" className="btn-primary text-xs sm:text-sm">
            <span>
              Explorer tout le catalogue
              {totalProducts ? ` (${totalProducts} pièces)` : ''}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 4. Coffrets Prêts à Offrir (avec ajout rapide direct) */}
      {coffrets.length > 0 && (
        <section className="container-x pt-10 sm:pt-12">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <span className="eyebrow">L’Art d’Offrir</span>
              <h2 className="font-serif text-xl sm:text-2xl text-[var(--ink)]">
                Coffrets prêts à commander
              </h2>
            </div>
            <Link
              href="/coffret"
              className="text-xs font-medium text-[var(--gold)] hover:underline inline-flex items-center gap-1"
            >
              <span>Composer sur mesure</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {coffrets.slice(0, 3).map((coffret) => (
              <div
                key={coffret.id}
                className="card p-4 flex items-center gap-4"
              >
                <Link
                  href="/coffret"
                  className="relative h-20 w-20 shrink-0 rounded-xl overflow-hidden bg-[var(--bg-elev-2)] border border-[var(--border)]"
                >
                  <Image
                    src={
                      coffret.image ||
                      getProductImage(
                        { images: coffret.items[0]?.images ?? [] },
                        0,
                      )
                    }
                    alt={coffret.nom}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--gold)]">
                    {coffret.tier}
                  </span>
                  <Link
                    href="/coffret"
                    className="block font-serif text-base text-[var(--ink)] truncate hover:text-[var(--gold)]"
                  >
                    {coffret.nom}
                  </Link>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--gold)]">
                      {formatFcfa(coffret.price, s.currency)}
                    </span>
                    {coffret.compareAt && coffret.compareAt > coffret.price && (
                      <span className="text-[11px] text-[var(--ink-soft)] line-through">
                        {formatFcfa(coffret.compareAt, s.currency)}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    addCoffret({
                      coffretId: coffret.id,
                      nom: coffret.nom,
                      slug: coffret.slug,
                      tier: coffret.tier,
                      unitPrice: coffret.price,
                      compareAt: coffret.compareAt,
                      imageUrl:
                        coffret.image ||
                        getProductImage(
                          { images: coffret.items[0]?.images ?? [] },
                          0,
                        ),
                      quantite: 1,
                    })
                  }
                  aria-label={`Ajouter ${coffret.nom} au panier`}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--gold)] text-[var(--gold-ink)] hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <ShoppingBag className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. Collections & Catégories (Compact Horizontal Strip) */}
      {(collections.length > 0 || categories.length > 0) && (
        <section className="container-x pt-10 sm:pt-12">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="font-serif text-lg sm:text-xl text-[var(--ink)]">
              Collections &amp; Catégories Maison
            </h2>
            <Link
              href="/boutique"
              className="text-xs text-[var(--ink-muted)] hover:text-[var(--gold)]"
            >
              Toutes les collections →
            </Link>
          </div>
          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-2">
            {collections.slice(0, 8).map((col) => (
              <Link
                key={col.id}
                href={`/boutique?collection=${col.slug}`}
                className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--gold)] px-4 py-2.5 text-xs font-medium text-[var(--ink)] transition-colors"
              >
                {col.nom}
              </Link>
            ))}
            {categories.slice(0, 8).map((cat) => (
              <Link
                key={cat.id}
                href={`/boutique?category=${cat.slug}`}
                className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg-elev)] hover:border-[var(--gold)] px-4 py-2.5 text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors"
              >
                {cat.nom}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 6. Compact Reassurance & Verified Reviews */}
      <div className="mt-10">
        <TrustBar />
      </div>

      {featuredReviews.length > 0 && (
        <section className="container-x pt-8">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="font-serif text-lg sm:text-xl text-[var(--ink)]">
              Avis vérifiés clients
            </h2>
            <Link
              href="/avis"
              className="text-xs font-medium text-[var(--gold)] hover:underline"
            >
              Laisser un avis →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {featuredReviews.slice(0, 3).map((rev) => (
              <article key={rev.id} className="card p-4 space-y-2">
                <div className="flex items-center gap-1 text-[var(--gold)]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < rev.rating
                          ? 'fill-[var(--gold)] text-[var(--gold)]'
                          : 'text-[var(--ink-soft)]/30'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-[var(--ink-muted)] line-clamp-3">
                  “{rev.comment}”
                </p>
                <div className="text-[11px] font-medium text-[var(--ink)]">
                  {rev.authorName}
                  {rev.authorCity ? ` · ${rev.authorCity}` : ''}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
