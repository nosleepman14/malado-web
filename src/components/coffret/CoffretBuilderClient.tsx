'use client';

import { Gift, ShoppingBag } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { COFFRET_TIER_INFO, formatFcfa } from '@/lib/format';
import { useCartStore } from '@/stores/useCartStore';
import type { PublicCoffret } from '@/types/storefront';

interface CoffretBuilderClientProps {
  coffrets: PublicCoffret[];
}

export function CoffretBuilderClient({ coffrets }: CoffretBuilderClientProps) {
  const { settings } = useStorefront();
  const addCoffret = useCartStore((s) => s.addCoffret);

  return (
    <div className="container-x py-8 sm:py-14 pb-32 lg:pb-14 space-y-10 sm:space-y-12">
      {/* Header */}
      <div className="max-w-2xl space-y-3">
        <span className="eyebrow">L’Art d’Offrir Malado</span>
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">
          Coffrets Prestige
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
          Découvrez les coffrets cadeaux exclusifs composés et préparés par la
          Maison Malado. Commandez votre écrin prêt à offrir en quelques clics.
        </p>
      </div>

      {/* Admin-curated Coffrets */}
      {coffrets.length > 0 ? (
        <section className="space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="eyebrow">Éditions Prêtes à Offrir</span>
              <h2 className="display text-3xl sm:text-4xl mt-1">
                Coffrets Signature
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {coffrets.map((coffret) => {
              const coverImg =
                coffret.image ||
                coffret.items[0]?.images?.[0]?.url ||
                '/brand/hero-fusion.webp';

              return (
                <article
                  key={coffret.id}
                  className="card card-hover overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-[16/10] w-full bg-[var(--bg-elev-2)] overflow-hidden">
                      <Image
                        src={coverImg}
                        alt={coffret.nom}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover"
                      />
                      <div className="absolute top-3 left-3 flex gap-2">
                        <span className="rounded-full bg-[var(--bg)]/85 backdrop-blur px-3 py-1 text-[11px] font-medium text-[var(--gold)] border border-[var(--border-strong)]">
                          {COFFRET_TIER_INFO[coffret.tier].label}
                        </span>
                        {coffret.savings > 0 && (
                          <span className="rounded-full bg-[var(--gold)] px-3 py-1 text-[11px] font-semibold text-[#0e0b08]">
                            -{formatFcfa(coffret.savings, settings.currency)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-5 space-y-3">
                      <h3 className="font-serif text-2xl text-[var(--ink)]">
                        {coffret.nom}
                      </h3>
                      {coffret.description && (
                        <p className="text-xs text-[var(--ink-muted)] line-clamp-2">
                          {coffret.description}
                        </p>
                      )}
                      <ul className="space-y-1 text-xs text-[var(--ink-soft)] pt-2 border-t border-[var(--border)]">
                        {coffret.items.map((item) => (
                          <li key={item.id}>
                            • {item.quantite}× {item.nom}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="p-5 pt-0 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-lg font-semibold text-[var(--gold)]">
                        {formatFcfa(coffret.price, settings.currency)}
                      </div>
                      {coffret.compareAt && coffret.compareAt > coffret.price && (
                        <div className="text-xs text-[var(--ink-soft)] line-through">
                          {formatFcfa(coffret.compareAt, settings.currency)}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!coffret.effectiveAvailability}
                      onClick={() =>
                        addCoffret({
                          coffretId: coffret.id,
                          nom: coffret.nom,
                          slug: coffret.slug,
                          tier: coffret.tier,
                          unitPrice: coffret.price,
                          compareAt: coffret.compareAt,
                          imageUrl: coverImg,
                          quantite: 1,
                        })
                      }
                      className="btn-primary !py-2.5 !px-4 text-xs"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>
                        {coffret.effectiveAvailability ? 'Ajouter' : 'Indisponible'}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="card p-10 text-center space-y-4">
          <Gift className="h-10 w-10 text-[var(--gold)] mx-auto" />
          <h2 className="font-serif text-2xl">
            Aucun coffret disponible pour le moment
          </h2>
          <p className="text-sm text-[var(--ink-muted)]">
            Nos équipes préparent de nouvelles éditions signature. Découvrez en
            attendant nos montres et pièces individuelles.
          </p>
          <div className="pt-2">
            <Link href="/boutique" className="btn-primary text-xs">
              Parcourir la boutique
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
