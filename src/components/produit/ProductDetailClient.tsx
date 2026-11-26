'use client';

import {
  ArrowLeft,
  Bell,
  Box,
  Check,
  Image as ImageIcon,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ProductReviewsSection } from '@/components/produit/ProductReviewsSection';

const Watch3D = dynamic(
  () => import('@/components/atelier/Watch3D').then((m) => m.Watch3D),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex items-center justify-center text-xs text-[var(--ink-muted)]">
        Chargement du modèle 3D interactif…
      </div>
    ),
  },
);
import { ProductCard } from '@/components/storefront/ProductCard';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { ApiError, storefrontApi } from '@/lib/api/client';
import {
  formatFcfa,
  GENDER_LABELS,
  getDiscountPercent,
  getProductImage,
  parseProductSpecs,
  PRODUCT_TYPE_LABELS,
} from '@/lib/format';
import { buildProductWhatsappMessage, buildWhatsappUrl } from '@/lib/whatsapp';
import { useCartStore } from '@/stores/useCartStore';
import type {
  ProductReviewsResponse,
  PublicProduct,
} from '@/types/storefront';

interface ProductDetailClientProps {
  product: PublicProduct;
  similarProducts: PublicProduct[];
  initialReviews: ProductReviewsResponse;
}

export function ProductDetailClient({
  product,
  similarProducts,
  initialReviews,
}: ProductDetailClientProps) {
  const { settings } = useStorefront();
  const addProduct = useCartStore((s) => s.addProduct);

  const sortedImages = [...(product.images ?? [])].sort(
    (a, b) => (a.position ?? 0) - (b.position ?? 0),
  );
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'photo' | '3d'>('photo');
  const has3dModel = Boolean(product.model3dUrl?.trim() || product.is3dEnabled);
  const activeImageUrl =
    sortedImages[activeImageIdx]?.url ?? getProductImage(product, 0);

  const [quantite, setQuantite] = useState(1);
  const [inscription, setInscription] = useState('');
  const [wristSizeCm, setWristSizeCm] = useState('');

  const [waitlistContact, setWaitlistContact] = useState('');
  const [waitlistBusy, setWaitlistBusy] = useState(false);
  const [waitlistMessage, setWaitlistMessage] = useState<string | null>(null);
  const [waitlistError, setWaitlistError] = useState<string | null>(null);

  const specs = parseProductSpecs(product.specs);
  const discountPct = getDiscountPercent(
    product.effectivePrice,
    product.compareAt,
  );
  const showCustomization =
    product.type === 'MONTRE' || product.type === 'BRACELET_MONTRE';

  const handleAddToCart = () => {
    const parsedWrist = Number(wristSizeCm);
    const hasCustom =
      showCustomization &&
      (inscription.trim().length > 0 ||
        (Number.isFinite(parsedWrist) && parsedWrist > 0));

    addProduct({
      produitId: product.id,
      nom: product.nom,
      slug: product.slug,
      unitPrice: product.effectivePrice,
      compareAt: product.compareAt,
      imageUrl: getProductImage(product, 0),
      quantite,
      ...(hasCustom
        ? {
            customization: {
              ...(inscription.trim() ? { inscription: inscription.trim() } : {}),
              ...(Number.isFinite(parsedWrist) && parsedWrist > 0
                ? { wristSizeCm: parsedWrist }
                : {}),
            },
          }
        : {}),
    });
  };

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWaitlistError(null);
    setWaitlistMessage(null);

    const trimmed = waitlistContact.trim();
    if (!trimmed) {
      setWaitlistError('Indiquez votre numéro WhatsApp ou votre adresse e-mail.');
      return;
    }

    const isEmail = trimmed.includes('@');
    setWaitlistBusy(true);
    try {
      await storefrontApi.joinWaitlist(
        product.id,
        isEmail ? { email: trimmed } : { phone: trimmed },
      );
      setWaitlistMessage(
        'Parfait ! Nous vous préviendrons en priorité dès que cette pièce sera disponible.',
      );
      setWaitlistContact('');
    } catch (err) {
      setWaitlistError(
        err instanceof ApiError
          ? err.message
          : 'Impossible d’enregistrer votre alerte.',
      );
    } finally {
      setWaitlistBusy(false);
    }
  };

  const whatsappHref = buildWhatsappUrl(
    settings.whatsappPhone,
    buildProductWhatsappMessage({
      productName: product.nom,
      priceFcfa: product.effectivePrice,
      sku: product.sku,
    }),
  );

  return (
    <div className="container-x py-6 sm:py-12 pb-28 lg:pb-12">
      <Link
        href="/boutique"
        className="inline-flex items-center gap-2 text-xs text-[var(--ink-muted)] hover:text-[var(--gold)] transition-colors mb-6"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Retour à la boutique</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Images & 3D Gallery (G-08) */}
        <div className="lg:col-span-6 space-y-4">
          {has3dModel && (
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-full border border-[var(--border-strong)] bg-[var(--surface)] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('photo')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    viewMode === 'photo'
                      ? 'bg-[var(--gold)] text-[#0e0b08]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>Photos</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    viewMode === '3d'
                      ? 'bg-[var(--gold)] text-[#0e0b08]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Box className="h-3.5 w-3.5" />
                  <span>Vue 3D 360°</span>
                </button>
              </div>
              {viewMode === '3d' && (
                <span className="text-[11px] text-[var(--ink-soft)]">
                  Faites glisser pour pivoter · Pincez pour zoomer
                </span>
              )}
            </div>
          )}

          <div className="card overflow-hidden p-2">
            <div className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden bg-[var(--bg-elev-2)]">
              {has3dModel && viewMode === '3d' ? (
                <Watch3D
                  dialColor="#14110f"
                  caseColor="#d4a853"
                  strapColor="#181412"
                  strapType="leather"
                  autoRotate={true}
                  model3dUrl={product.model3dUrl}
                />
              ) : (
                <Image
                  src={activeImageUrl}
                  alt={product.nom}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  className="object-cover"
                />
              )}
            </div>
          </div>

          {sortedImages.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {sortedImages.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`Voir la photo ${idx + 1}`}
                  className={`relative aspect-square rounded-xl overflow-hidden border transition-all cursor-pointer ${
                    idx === activeImageIdx
                      ? 'border-[var(--gold)] ring-2 ring-[var(--gold)]/30'
                      : 'border-[var(--border)] opacity-75 hover:opacity-100'
                  }`}
                >
                  <Image
                    src={img.url}
                    alt={img.altText || product.nom}
                    fill
                    sizes="120px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--gold)] uppercase tracking-[0.2em]">
              <span>
                {product.collection?.nom ??
                  product.categorie?.nom ??
                  PRODUCT_TYPE_LABELS[product.type]}
              </span>
              <span>·</span>
              <span>{GENDER_LABELS[product.gender]}</span>
            </div>

            <h1 className="display text-4xl sm:text-5xl mt-2 text-[var(--ink)]">
              {product.nom}
            </h1>

            {product.sku && (
              <div className="mt-1.5 text-xs font-mono text-[var(--ink-soft)]">
                Réf. {product.sku}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-2xl sm:text-3xl font-semibold text-[var(--gold)]">
              {formatFcfa(product.effectivePrice, settings.currency)}
            </span>

            {product.compareAt && product.compareAt > product.effectivePrice && (
              <span className="text-base text-[var(--ink-soft)] line-through">
                {formatFcfa(product.compareAt, settings.currency)}
              </span>
            )}

            {(product.appliedPromotion || discountPct) && (
              <span className="rounded-full bg-[var(--gold)]/15 border border-[var(--border-strong)] px-3 py-1 text-xs font-medium text-[var(--gold)]">
                {product.appliedPromotion
                  ? `${product.appliedPromotion.nom} (-${product.appliedPromotion.percent}%)`
                  : `-${discountPct}%`}
              </span>
            )}
          </div>

          <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
            {product.description ||
              'Pièce authentifiée de la Maison Malado, livrée dans son écrin officiel avec certificat de garantie.'}
          </p>

          {showCustomization && product.estDisponible && (
            <div className="card p-4 sm:p-5 space-y-3.5">
              <div className="eyebrow">Personnalisation Atelier</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="engraving" className="label">
                    Gravure au dos (optionnel)
                  </label>
                  <input
                    id="engraving"
                    type="text"
                    maxLength={28}
                    value={inscription}
                    onChange={(e) => setInscription(e.target.value)}
                    placeholder="Initiales ou date..."
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="wrist-size" className="label">
                    Tour de poignet cm (optionnel)
                  </label>
                  <input
                    id="wrist-size"
                    type="number"
                    min={12}
                    max={24}
                    step={0.5}
                    value={wristSizeCm}
                    onChange={(e) => setWristSizeCm(e.target.value)}
                    placeholder="Ex. 17.5"
                    className="input"
                  />
                </div>
              </div>
            </div>
          )}

          {product.estDisponible ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-1.5 py-1">
                  <button
                    type="button"
                    onClick={() => setQuantite((q) => Math.max(1, q - 1))}
                    aria-label="Diminuer la quantité"
                    className="h-9 w-9 flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="px-4 text-sm font-semibold tabular-nums">
                    {quantite}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantite((q) => Math.min(20, q + 1))}
                    aria-label="Augmenter la quantité"
                    className="h-9 w-9 flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="btn-primary flex-1 min-w-[200px]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Ajouter au panier</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost flex-1 text-xs"
                >
                  <MessageCircle className="h-4 w-4 text-[var(--wa)]" />
                  <span>Commander / Question WhatsApp</span>
                </a>

                {product.is3dEnabled && (
                  <Link href="/atelier" className="btn-ghost text-xs">
                    <Box className="h-4 w-4 text-[var(--gold)]" />
                    <span>Voir en Atelier 3D</span>
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <form
              id="waitlist-form"
              onSubmit={handleWaitlistSubmit}
              className="card p-5 space-y-3"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--gold)]">
                <Bell className="h-4 w-4" />
                <span>Pièce temporairement épuisée — Alerte Réassort</span>
              </div>
              <p className="text-xs text-[var(--ink-muted)]">
                Laissez votre téléphone WhatsApp ou e-mail pour recevoir une
                alerte immédiate dès le retour en stock.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={waitlistContact}
                  onChange={(e) => setWaitlistContact(e.target.value)}
                  placeholder="+221 77 ... ou nom@email.com"
                  className="input flex-1"
                />
                <button
                  type="submit"
                  disabled={waitlistBusy}
                  className="btn-primary shrink-0 text-xs"
                >
                  {waitlistBusy ? 'Inscription...' : 'Me prévenir'}
                </button>
              </div>
              {waitlistError && (
                <p className="text-xs text-[var(--terracotta)]">{waitlistError}</p>
              )}
              {waitlistMessage && (
                <p className="text-xs text-[var(--sage)] inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5" />
                  {waitlistMessage}
                </p>
              )}
            </form>
          )}

          {specs.length > 0 && (
            <div className="card p-5 space-y-3">
              <div className="eyebrow">Caractéristiques</div>
              <dl className="divide-y divide-[var(--border)] text-sm">
                {specs.map((spec, idx) => (
                  <div
                    key={`${idx}-${spec.label}-${spec.value}`}
                    className="py-2.5 flex items-center justify-between gap-4"
                  >
                    <dt className="text-[var(--ink-soft)]">{spec.label}</dt>
                    <dd className="text-[var(--ink)] font-medium text-right">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      <ProductReviewsSection
        productId={product.id}
        initialReviews={initialReviews}
      />

      {similarProducts.length > 0 && (
        <section className="pt-14 mt-14 border-t border-[var(--border)]">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <span className="eyebrow">À découvrir également</span>
              <h2 className="display text-3xl sm:text-4xl mt-2">
                Dans le même univers
              </h2>
            </div>
            <Link href="/boutique" className="btn-ghost text-xs">
              Tout voir
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {similarProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile Purchase Bar */}
      <div className="lg:hidden fixed bottom-[60px] inset-x-0 z-30 border-t border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-xl px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] text-[var(--ink-soft)] truncate">
            {product.nom}
          </div>
          <div className="text-sm font-semibold text-[var(--gold)]">
            {formatFcfa(product.effectivePrice, settings.currency)}
          </div>
        </div>

        {product.estDisponible ? (
          <button
            type="button"
            onClick={handleAddToCart}
            className="btn-primary !py-2 !px-4 text-xs shrink-0"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Ajouter</span>
          </button>
        ) : (
          <a
            href="#waitlist-form"
            className="btn-ghost !py-2 !px-4 text-xs shrink-0"
          >
            <Bell className="h-3.5 w-3.5 text-[var(--gold)]" />
            <span>Me prévenir</span>
          </a>
        )}
      </div>
    </div>
  );
}
