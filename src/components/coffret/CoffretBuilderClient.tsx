'use client';

import {
  Check,
  Gift,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { storefrontApi } from '@/lib/api/client';
import { COFFRET_TIER_INFO, formatFcfa, getProductImage } from '@/lib/format';
import { useCartStore } from '@/stores/useCartStore';
import type {
  CoffretSimulationResult,
  CoffretTier,
  ProductType,
  PublicCoffret,
  PublicProduct,
} from '@/types/storefront';

const PICKER_TYPE_TABS: Array<{ id: 'TOUS' | ProductType; label: string }> = [
  { id: 'TOUS', label: 'Tous' },
  { id: 'MONTRE', label: 'Montres' },
  { id: 'SAC', label: 'Sacs' },
  { id: 'BIJOU', label: 'Bijoux' },
  { id: 'MAROQUINERIE', label: 'Maroquinerie' },
  { id: 'BRACELET_MONTRE', label: 'Bracelets' },
  { id: 'LUNETTES', label: 'Lunettes' },
];

interface CoffretBuilderClientProps {
  coffrets: PublicCoffret[];
  products: PublicProduct[];
}

export function CoffretBuilderClient({
  coffrets,
  products,
}: CoffretBuilderClientProps) {
  const { settings } = useStorefront();
  const addCoffret = useCartStore((s) => s.addCoffret);
  const addCustomCoffret = useCartStore((s) => s.addCustomCoffret);

  const availableProducts = useMemo(
    () => products.filter((p) => p.estDisponible && p.type !== 'COFFRET'),
    [products],
  );
  const [tier, setTier] = useState<CoffretTier>('PREMIUM');
  const [selectedQty, setSelectedQty] = useState<Record<string, number>>({});
  const [giftMessage, setGiftMessage] = useState('');
  const [pickerType, setPickerType] = useState<'TOUS' | ProductType>('TOUS');
  const [pickerQuery, setPickerQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(12);
  const [simulation, setSimulation] = useState<CoffretSimulationResult | null>(
    null,
  );
  const [simLoading, setSimLoading] = useState(false);

  const selectedList = useMemo(
    () =>
      availableProducts
        .map((p) => ({
          product: p,
          quantite: selectedQty[p.id] ?? 0,
        }))
        .filter((entry) => entry.quantite > 0),
    [availableProducts, selectedQty],
  );

  const filteredPickerProducts = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return availableProducts.filter((p) => {
      if (pickerType !== 'TOUS' && p.type !== pickerType) return false;
      if (!q) return true;
      return (
        p.nom.toLowerCase().includes(q) ||
        (p.collection?.nom ?? '').toLowerCase().includes(q)
      );
    });
  }, [availableProducts, pickerType, pickerQuery]);

  const displayedPickerProducts = useMemo(
    () => filteredPickerProducts.slice(0, visibleCount),
    [filteredPickerProducts, visibleCount],
  );

  const totalUnits = selectedList.reduce((sum, e) => sum + e.quantite, 0);
  const selectionKey = JSON.stringify(selectedQty);
  const activeSimulation = selectedList.length === 0 ? null : simulation;

  useEffect(() => {
    if (selectedList.length === 0) return;

    const timer = window.setTimeout(async () => {
      setSimLoading(true);
      try {
        const res = await storefrontApi.simulateCoffret({
          tier,
          items: selectedList.map((entry) => ({
            produitId: entry.product.id,
            quantite: entry.quantite,
          })),
        });
        setSimulation(res);
      } catch {
        setSimulation(null);
      } finally {
        setSimLoading(false);
      }
    }, 180);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tier, selectionKey]);

  const setProductQuantity = (productId: string, nextQty: number) => {
    setSelectedQty((prev) => {
      const clamped = Math.max(0, Math.min(6, nextQty));
      if (clamped === 0) {
        const { [productId]: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [productId]: clamped };
    });
  };

  const tierSupplements: Record<CoffretTier, number> = {
    ESSENTIEL: settings.coffretEssentielSupplement,
    PREMIUM: settings.coffretPremiumSupplement,
    PRESTIGE: settings.coffretPrestigeSupplement,
  };

  const handleAddCustomToCart = () => {
    if (!activeSimulation || selectedList.length === 0) return;
    addCustomCoffret({
      tier,
      items: selectedList.map((entry) => ({
        produitId: entry.product.id,
        nom: entry.product.nom,
        unitPrice: entry.product.effectivePrice,
        imageUrl: getProductImage(entry.product, 0),
        quantite: entry.quantite,
      })),
      unitPrice: activeSimulation.price,
      compareAt: activeSimulation.compareAt,
      discountPercent: activeSimulation.discountPercent,
      tierSupplement: activeSimulation.tierSupplement,
      giftMessage: giftMessage.trim() || undefined,
      imageUrl: getProductImage(selectedList[0].product, 0),
      quantite: 1,
    });
  };

  return (
    <div className="container-x py-8 sm:py-14 pb-32 lg:pb-14 space-y-12 sm:space-y-16">
      {/* Header */}
      <div className="max-w-2xl space-y-3">
        <span className="eyebrow">L’Art d’Offrir Malado</span>
        <h1 className="display text-4xl sm:text-5xl lg:text-6xl">
          Coffrets Prestige &amp; Sur Mesure
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
          Sélectionnez un coffret imaginé par la Maison ou composez votre
          propre assortiment : profitez automatiquement de -
          {settings.coffretTwoItemsDiscount}% dès 2 pièces et -
          {settings.coffretThreePlusDiscount}% dès 3 pièces.
        </p>
      </div>

      {/* Ready-made Coffrets */}
      {coffrets.length > 0 && (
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
      )}

      {/* Custom Coffret Composer */}
      <section className="space-y-8 pt-6 border-t border-[var(--border)]">
        <div>
          <span className="eyebrow">Configurateur Dynamique</span>
          <h2 className="display text-3xl sm:text-4xl mt-1">
            Composer votre coffret sur mesure
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Builder Left */}
          <div className="lg:col-span-8 space-y-6">
            {/* Step 1: Tier */}
            <div className="card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="eyebrow">1. Choisissez votre écrin</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {(['ESSENTIEL', 'PREMIUM', 'PRESTIGE'] as CoffretTier[]).map(
                  (t) => {
                    const info = COFFRET_TIER_INFO[t];
                    const active = tier === t;
                    const sup = tierSupplements[t];
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTier(t)}
                        className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                          active
                            ? 'border-[var(--gold)] bg-[var(--gold)]/10'
                            : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-serif text-xl text-[var(--ink)]">
                            {info.label}
                          </span>
                          {active && <Check className="h-4 w-4 text-[var(--gold)]" />}
                        </div>
                        <p className="text-xs text-[var(--ink-muted)] mt-1">
                          {info.subtitle}
                        </p>
                        <div className="mt-3 text-xs font-semibold text-[var(--gold)]">
                          {sup > 0
                            ? `+ ${formatFcfa(sup, settings.currency)}`
                            : 'Écrin offert'}
                        </div>
                      </button>
                    );
                  },
                )}
              </div>
            </div>

            {/* Step 2: Products */}
            <div className="card p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="eyebrow">2. Sélectionnez vos pièces</span>
                <span className="text-xs text-[var(--ink-muted)]">
                  {totalUnits} pièce{totalUnits > 1 ? 's' : ''} sélectionnée
                  {totalUnits > 1 ? 's' : ''}
                </span>
              </div>

              <div className="relative">
                <Search className="h-4 w-4 text-[var(--ink-soft)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={pickerQuery}
                  onChange={(e) => {
                    setPickerQuery(e.target.value);
                    setVisibleCount(12);
                  }}
                  placeholder="Rechercher une montre, un sac, un bijou..."
                  className="input !pl-10"
                  aria-label="Filtrer les pièces pour votre coffret"
                />
              </div>

              <div className="flex md:flex-wrap overflow-x-auto no-scrollbar gap-2 -mx-4 px-4 sm:mx-0 sm:px-0">
                {PICKER_TYPE_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    data-active={pickerType === tab.id}
                    onClick={() => {
                      setPickerType(tab.id);
                      setVisibleCount(12);
                    }}
                    className="chip shrink-0"
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {displayedPickerProducts.length === 0 ? (
                <p className="text-sm text-[var(--ink-muted)] py-6 text-center">
                  Aucune pièce disponible ne correspond à ce filtre.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {displayedPickerProducts.map((product) => {
                      const qty = selectedQty[product.id] ?? 0;
                      const img = getProductImage(product, 0);
                      return (
                        <div
                          key={product.id}
                          className={`rounded-2xl border p-3 flex items-center gap-3 transition-colors ${
                            qty > 0
                              ? 'border-[var(--gold)] bg-[var(--gold)]/5'
                              : 'border-[var(--border)] bg-[var(--surface)]'
                          }`}
                        >
                          <div className="relative h-14 w-14 sm:h-16 sm:w-16 rounded-xl overflow-hidden bg-[var(--bg-elev-2)] shrink-0">
                            <Image
                              src={img}
                              alt={product.nom}
                              fill
                              sizes="64px"
                              className="object-cover"
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="text-xs sm:text-sm font-medium text-[var(--ink)] truncate">
                              {product.nom}
                            </div>
                            <div className="text-xs font-semibold text-[var(--gold)] mt-0.5">
                              {formatFcfa(product.effectivePrice, settings.currency)}
                            </div>
                          </div>

                          <div className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--bg)]">
                            <button
                              type="button"
                              onClick={() =>
                                setProductQuantity(product.id, qty - 1)
                              }
                              aria-label={`Retirer ${product.nom}`}
                              className="h-8 w-8 flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="px-2 text-xs font-semibold tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setProductQuantity(product.id, qty + 1)
                              }
                              aria-label={`Ajouter ${product.nom}`}
                              className="h-8 w-8 flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {filteredPickerProducts.length > visibleCount && (
                    <div className="pt-2 text-center">
                      <button
                        type="button"
                        onClick={() => setVisibleCount((prev) => prev + 12)}
                        className="btn-ghost text-xs"
                      >
                        Afficher plus ({filteredPickerProducts.length - visibleCount}{' '}
                        restantes)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Summary Sticky Right */}
          <aside className="lg:col-span-4 card p-6 space-y-5 lg:sticky lg:top-24">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="eyebrow">Votre Écrin</span>
                <h3 className="font-serif text-2xl mt-0.5">
                  Coffret {COFFRET_TIER_INFO[tier].label}
                </h3>
              </div>
              <Gift className="h-6 w-6 text-[var(--gold)]" />
            </div>

            {selectedList.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] p-5 text-center text-xs text-[var(--ink-muted)]">
                Ajoutez au moins une pièce à gauche pour calculer votre tarif
                coffret en direct.
              </div>
            ) : (
              <ul className="space-y-2 text-xs border-y border-[var(--border)] py-3.5">
                {selectedList.map((entry) => (
                  <li
                    key={entry.product.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="text-[var(--ink)] truncate">
                      {entry.quantite}× {entry.product.nom}
                    </span>
                    <span className="text-[var(--ink-muted)] shrink-0">
                      {formatFcfa(
                        entry.product.effectivePrice * entry.quantite,
                        settings.currency,
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div>
              <label htmlFor="coffret-gift-message" className="label">
                Mot doux calligraphié (optionnel)
              </label>
              <textarea
                id="coffret-gift-message"
                rows={2}
                maxLength={240}
                value={giftMessage}
                onChange={(e) => setGiftMessage(e.target.value)}
                placeholder="Ex. Joyeux anniversaire depuis Dakar..."
                className="input"
              />
            </div>

            {activeSimulation && (
              <div className="space-y-2 text-xs pt-2 border-t border-[var(--border)]">
                <div className="flex justify-between text-[var(--ink-muted)]">
                  <span>Sous-total catalogue</span>
                  <span>
                    {formatFcfa(
                      activeSimulation.catalogueSubtotal,
                      settings.currency,
                    )}
                  </span>
                </div>
                {activeSimulation.discountPercent > 0 && (
                  <div className="flex justify-between text-[var(--sage)] font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5" />
                      Remise coffret (-{activeSimulation.discountPercent}%)
                    </span>
                    <span>
                      -{formatFcfa(activeSimulation.savings, settings.currency)}
                    </span>
                  </div>
                )}
                {activeSimulation.tierSupplement > 0 && (
                  <div className="flex justify-between text-[var(--ink-muted)]">
                    <span>Écrin {COFFRET_TIER_INFO[tier].label}</span>
                    <span>
                      +
                      {formatFcfa(
                        activeSimulation.tierSupplement,
                        settings.currency,
                      )}
                    </span>
                  </div>
                )}
                <div className="flex items-baseline justify-between pt-2 border-t border-[var(--border)]">
                  <span className="text-sm font-medium text-[var(--ink)]">
                    Total coffret
                  </span>
                  <span className="text-xl font-semibold text-[var(--gold)]">
                    {formatFcfa(activeSimulation.price, settings.currency)}
                  </span>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={
                !activeSimulation || simLoading || selectedList.length === 0
              }
              onClick={handleAddCustomToCart}
              className="btn-primary w-full"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>
                {simLoading
                  ? 'Calcul en cours...'
                  : 'Ajouter mon coffret au panier'}
              </span>
            </button>
          </aside>
        </div>
      </section>

      {selectedList.length > 0 && (
        <div className="lg:hidden fixed bottom-[60px] inset-x-0 z-30 border-t border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-xl px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] text-[var(--ink-soft)] truncate">
              Coffret {COFFRET_TIER_INFO[tier].label} · {totalUnits} pièce
              {totalUnits > 1 ? 's' : ''}
            </div>
            <div className="text-sm font-semibold text-[var(--gold)]">
              {activeSimulation
                ? formatFcfa(activeSimulation.price, settings.currency)
                : 'Calcul...'}
            </div>
          </div>

          <button
            type="button"
            disabled={!activeSimulation || simLoading}
            onClick={handleAddCustomToCart}
            className="btn-primary !py-2 !px-4 text-xs shrink-0"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Ajouter coffret</span>
          </button>
        </div>
      )}
    </div>
  );
}
