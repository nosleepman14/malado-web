'use client';

import { Bell, Heart, ShoppingBag } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import {
  formatFcfa,
  GENDER_LABELS,
  getDiscountPercent,
  getProductImage,
  PRODUCT_TYPE_LABELS,
} from '@/lib/format';
import { useCartStore } from '@/stores/useCartStore';
import { useWishlistStore } from '@/stores/useWishlistStore';
import type { PublicProduct } from '@/types/storefront';

const emptySubscribe = () => () => {};

export function ProductCard({ product }: { product: PublicProduct }) {
  const { settings } = useStorefront();
  const addProduct = useCartStore((s) => s.addProduct);
  const wishlistIds = useWishlistStore((s) => s.productIds);
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const isSaved = mounted && wishlistIds.includes(product.id);
  const imgUrl = getProductImage(product, 0);
  const discountPct = getDiscountPercent(
    product.effectivePrice,
    product.compareAt,
  );
  const promoLabel = product.appliedPromotion
    ? `-${product.appliedPromotion.percent}%`
    : discountPct
      ? `-${discountPct}%`
      : null;

  return (
    <article className="card card-hover h-full w-full overflow-hidden flex flex-col group">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--bg-elev-2)]">
        <Link
          href={`/produit/${product.slug}`}
          className="block h-full w-full"
        >
          <Image
            src={imgUrl}
            alt={product.nom}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </Link>

        <div className="pointer-events-none absolute top-2 left-2 sm:top-3 sm:left-3 flex flex-wrap gap-1">
          {!product.estDisponible && (
            <span className="rounded-full bg-[var(--bg)]/85 backdrop-blur px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] font-medium text-[var(--ink-muted)] border border-[var(--border)]">
              Épuisé
            </span>
          )}
          {promoLabel && product.estDisponible && (
            <span className="rounded-full bg-[var(--gold)] px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] font-semibold text-[#0e0b08]">
              {promoLabel}
            </span>
          )}
          {product.is3dEnabled && (
            <span className="hidden sm:inline-flex rounded-full bg-[var(--bg)]/80 backdrop-blur px-2.5 py-1 text-[11px] font-medium text-[var(--gold)] border border-[var(--border-strong)]">
              3D
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isSaved ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          aria-pressed={isSaved}
          className={`absolute top-2 right-2 sm:top-3 sm:right-3 h-8 w-8 rounded-full flex items-center justify-center backdrop-blur border transition-colors cursor-pointer ${
            isSaved
              ? 'bg-[var(--gold)] text-[var(--gold-ink)] border-[var(--gold)]'
              : 'bg-[var(--bg)]/75 text-[var(--ink)] border-[var(--border)] hover:border-[var(--gold)]'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="p-2.5 sm:p-3.5 flex-1 flex flex-col gap-2">
        <div>
          <div className="flex items-center justify-between gap-1.5 text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[var(--ink-soft)]">
            <span className="truncate">
              {product.collection?.nom ??
                product.categorie?.nom ??
                PRODUCT_TYPE_LABELS[product.type]}
            </span>
            <span className="hidden sm:inline shrink-0">
              {GENDER_LABELS[product.gender]}
            </span>
          </div>

          <Link
            href={`/produit/${product.slug}`}
            className="mt-0.5 block font-serif text-[15px] sm:text-lg leading-snug text-[var(--ink)] group-hover:text-[var(--gold)] transition-colors line-clamp-2"
          >
            {product.nom}
          </Link>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-semibold text-[var(--gold)] whitespace-nowrap">
              {formatFcfa(product.effectivePrice, settings.currency)}
            </div>
            {product.compareAt && product.compareAt > product.effectivePrice && (
              <div className="text-[11px] text-[var(--ink-soft)] line-through whitespace-nowrap">
                {formatFcfa(product.compareAt, settings.currency)}
              </div>
            )}
          </div>

          {product.estDisponible ? (
            <button
              type="button"
              onClick={() =>
                addProduct({
                  produitId: product.id,
                  nom: product.nom,
                  slug: product.slug,
                  unitPrice: product.effectivePrice,
                  compareAt: product.compareAt,
                  imageUrl: imgUrl,
                  quantite: 1,
                })
              }
              aria-label={`Ajouter ${product.nom} au panier`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--gold)] hover:opacity-90 px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold text-[var(--gold-ink)] transition-opacity cursor-pointer shrink-0"
            >
              <ShoppingBag className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              <span>Ajouter</span>
            </button>
          ) : (
            <Link
              href={`/produit/${product.slug}`}
              aria-label={`Être prévenu pour ${product.nom}`}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium text-[var(--ink)] hover:border-[var(--gold)] transition-colors shrink-0"
            >
              <Bell className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[var(--gold)]" />
              <span>Prévenir</span>
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
