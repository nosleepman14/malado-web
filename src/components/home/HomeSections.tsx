'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Award,
  Box,
  CheckCircle2,
  Compass,
  Gift,
  MapPin,
  Sparkles,
  Star,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { ProductCard } from '@/components/storefront/ProductCard';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { TrustBar } from '@/components/storefront/TrustBar';
import { formatFcfa, PRODUCT_TYPE_LABELS } from '@/lib/format';
import type {
  CustomerReview,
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
  coffrets: PublicCoffret[];
  featuredReviews: CustomerReview[];
}

export function HomeSections({
  settings,
  categories,
  collections,
  products,
  coffrets,
  featuredReviews,
}: HomeSectionsProps) {
  const { settings: ctxSettings } = useStorefront();
  const s = ctxSettings || settings;
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !rootRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 28,
        opacity: 0,
        stagger: 0.1,
        duration: 0.8,
        ease: 'power3.out',
      });

      gsap.utils.toArray<HTMLElement>('.reveal-section').forEach((el) => {
        gsap.from(el, {
          y: 26,
          opacity: 0,
          duration: 0.75,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const heroWatch = products[0] ?? null;
  const featuredCollections = collections.slice(0, 6);

  return (
    <div ref={rootRef}>
      {/* Hero */}
      <section className="relative overflow-hidden py-8 sm:py-16 lg:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[520px] w-[860px] rounded-full bg-[var(--gold)]/10 blur-[120px]"
        />

        <div className="container-x grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-5 sm:space-y-6">
            <div className="hero-reveal inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-1.5 text-[11px] sm:text-xs text-[var(--gold)]">
              <Sparkles className="h-3.5 w-3.5" />
              <span className="uppercase tracking-[0.2em]">
                Maison Malado · Dakar &amp; Diaspora
              </span>
            </div>

            <h1 className="hero-reveal display text-4xl sm:text-6xl lg:text-7xl text-[var(--ink)]">
              Le temps, <br />
              <span className="gold-text italic">à l’africaine.</span>
            </h1>

            <p className="hero-reveal max-w-xl text-sm sm:text-lg text-[var(--ink-muted)] leading-relaxed">
              {s.tagline?.trim() || 'Le temps, à l’africaine.'} Des garde-temps
              dessinés entre héritage ouest-africain et précision contemporaine,
              livrés à Dakar, dans toutes les régions du Sénégal et auprès de
              la diaspora.
            </p>

            <div className="hero-reveal flex flex-wrap items-center gap-2.5 sm:gap-3.5 pt-1 sm:pt-2">
              <Link href="/boutique" className="btn-primary w-full sm:w-auto">
                <span>Explorer la boutique</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link href="/atelier" className="btn-ghost flex-1 sm:flex-none text-xs sm:text-sm">
                <Box className="h-4 w-4 text-[var(--gold)]" />
                <span>Atelier 3D</span>
              </Link>

              <Link href="/coffret" className="btn-ghost flex-1 sm:flex-none text-xs sm:text-sm">
                <Gift className="h-4 w-4 text-[var(--gold)]" />
                <span>Coffrets</span>
              </Link>
            </div>

            <div className="hero-reveal pt-5 sm:pt-6 grid grid-cols-3 gap-3 sm:gap-4 max-w-lg border-t border-[var(--border)]">
              <div>
                <div className="font-serif text-xl sm:text-3xl text-[var(--gold)]">
                  {collections.length || '100%'}
                </div>
                <div className="text-[11px] sm:text-xs text-[var(--ink-soft)] mt-0.5">
                  {collections.length ? 'Collections actives' : 'Créations Maison'}
                </div>
              </div>
              <div>
                <div className="font-serif text-xl sm:text-3xl text-[var(--gold)]">
                  -{s.coffretThreePlusDiscount}%
                </div>
                <div className="text-[11px] sm:text-xs text-[var(--ink-soft)] mt-0.5">
                  Sur coffrets 3+ pièces
                </div>
              </div>
              <div>
                <div className="font-serif text-xl sm:text-3xl text-[var(--gold)]">
                  {s.enabledPaymentMethods.length}
                </div>
                <div className="text-[11px] sm:text-xs text-[var(--ink-soft)] mt-0.5">
                  Moyens de paiement
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 hero-reveal">
            <div className="card relative overflow-hidden p-2.5 sm:p-4">
              <div className="relative aspect-[4/3] sm:aspect-[4/5] w-full rounded-2xl overflow-hidden bg-[var(--bg-elev-2)]">
                <Image
                  src="/brand/hero-fusion.webp"
                  alt="Montre Malado Fusion Signature"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

                <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/15 bg-black/55 backdrop-blur-md p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-[0.22em] text-[#e7c67e]">
                      {heroWatch ? 'Pièce en vedette' : 'Série Fusion'}
                    </div>
                    <div className="font-serif text-xl text-white truncate mt-0.5">
                      {heroWatch ? heroWatch.nom : 'Malado Fusion Dakar'}
                    </div>
                    {heroWatch && (
                      <div className="text-xs font-medium text-[#d4a853] mt-0.5">
                        {formatFcfa(heroWatch.effectivePrice, s.currency)}
                      </div>
                    )}
                  </div>

                  <Link
                    href={heroWatch ? `/produit/${heroWatch.slug}` : '/atelier'}
                    className="btn-primary !py-2 !px-4 text-xs shrink-0"
                  >
                    {heroWatch ? 'Voir' : '3D'}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <TrustBar />

      {/* Categories & Collections */}
      {(collections.length > 0 || categories.length > 0) && (
        <section className="py-16 sm:py-20 reveal-section">
          <div className="container-x">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <span className="eyebrow">Univers &amp; Signatures</span>
                <h2 className="display text-3xl sm:text-5xl mt-2">
                  Nos collections Maison
                </h2>
              </div>
              <Link href="/boutique" className="btn-ghost text-xs self-start">
                <span>Tout le catalogue</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {featuredCollections.length > 0 && (
              <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3.5 -mx-5 px-5 md:mx-0 md:px-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-5">
                {featuredCollections.map((col) => (
                  <Link
                    key={col.id}
                    href={`/boutique?collection=${col.slug}`}
                    className="card card-hover min-w-[78%] sm:min-w-[54%] md:min-w-0 snap-start p-5 sm:p-6 flex flex-col justify-between min-h-[210px] sm:min-h-[230px] relative overflow-hidden group"
                  >
                    {col.imageUrl ? (
                      <>
                        <Image
                          src={col.imageUrl}
                          alt={col.nom}
                          fill
                          sizes="(max-width: 768px) 80vw, 33vw"
                          className="object-cover opacity-35 group-hover:opacity-45 transition-opacity duration-500"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[var(--bg)] via-[var(--bg)]/75 to-transparent"
                        />
                      </>
                    ) : (
                      <div
                        aria-hidden="true"
                        className="absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-20 blur-2xl"
                        style={{ background: col.accentColor || 'var(--gold)' }}
                      />
                    )}

                    <div className="relative z-10">
                      <span className="eyebrow">Collection</span>
                      <h3 className="font-serif text-2xl sm:text-3xl text-[var(--ink)] mt-2">
                        {col.nom}
                      </h3>
                      {col.description && (
                        <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-2 line-clamp-2">
                          {col.description}
                        </p>
                      )}
                    </div>

                    <div className="relative z-10 mt-6 inline-flex items-center gap-2 text-xs font-medium text-[var(--gold)]">
                      <span>Découvrir les pièces</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {collections.length > featuredCollections.length && (
              <div className="mt-5">
                <Link
                  href="/boutique"
                  className="text-xs text-[var(--gold)] hover:underline inline-flex items-center gap-1.5"
                >
                  <span>Voir toutes les {collections.length} collections</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {categories.length > 0 && (
              <div className="mt-6 flex md:flex-wrap overflow-x-auto no-scrollbar gap-2 -mx-5 px-5 md:mx-0 md:px-0">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/boutique?category=${cat.slug}`}
                    className="chip shrink-0"
                  >
                    <span>{cat.nom}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Latest Catalog Pieces */}
      <section className="py-12 sm:py-20 reveal-section border-t border-[var(--border)]">
        <div className="container-x">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
            <div>
              <span className="eyebrow">Sélection Actuelle</span>
              <h2 className="display text-3xl sm:text-5xl mt-2">
                Pièces du moment
              </h2>
            </div>
            <Link href="/boutique" className="btn-ghost text-xs self-start">
              <span>Voir toutes les créations</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {products.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="card p-8 sm:p-12 text-center">
              <Compass className="h-8 w-8 text-[var(--gold)] mx-auto mb-3" />
              <h3 className="font-serif text-2xl sm:text-3xl text-[var(--ink)]">
                Nouvelle collection en cours d’exposition
              </h3>
              <p className="text-sm text-[var(--ink-muted)] mt-2 max-w-md mx-auto">
                Nos premières références ajoutées depuis l’espace Maison
                apparaîtront ici instantanément. En attendant, explorez notre
                Atelier 3D Fusion.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link href="/atelier" className="btn-primary text-xs">
                  Ouvrir l’Atelier 3D
                </Link>
                <Link href="/boutique" className="btn-ghost text-xs">
                  Aller à la boutique
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Atelier 3D & Custom Coffret */}
      <section className="py-16 sm:py-20 reveal-section">
        <div className="container-x grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-7 sm:p-10 relative overflow-hidden flex flex-col justify-between">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 -right-16 h-60 w-60 rounded-full bg-[var(--gold)]/15 blur-3xl"
            />
            <div>
              <span className="eyebrow">Expérience Interactive</span>
              <h2 className="display text-3xl sm:text-4xl mt-2">
                Atelier 3D Malado Fusion
              </h2>
              <p className="text-sm sm:text-base text-[var(--ink-muted)] mt-3 leading-relaxed">
                Manipulez le boîtier à 360°, associez cadran ébène, or champagne
                ou rouge latérite, choisissez votre bracelet cuir ou acier et
                visualisez votre gravure au dos du boîtier.
              </p>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/atelier" className="btn-primary text-xs">
                <Box className="h-4 w-4" />
                <span>Lancer l’Atelier 3D</span>
              </Link>
            </div>
          </div>

          <div className="card p-7 sm:p-10 relative overflow-hidden flex flex-col justify-between">
            <div>
              <span className="eyebrow">L’Art d’Offrir</span>
              <h2 className="display text-3xl sm:text-4xl mt-2">
                Coffrets Prestige &amp; Sur Mesure
              </h2>
              <p className="text-sm sm:text-base text-[var(--ink-muted)] mt-3 leading-relaxed">
                Choisissez un coffret signé par la Maison ou composez votre
                assortiment librement avec remise automatique de -{s.coffretTwoItemsDiscount}%
                dès 2 pièces et -{s.coffretThreePlusDiscount}% dès 3 pièces.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-[var(--border)]">
              <div className="text-xs text-[var(--ink-soft)]">
                {coffrets.length > 0
                  ? `${coffrets.length} coffret${coffrets.length > 1 ? 's' : ''} prêt${coffrets.length > 1 ? 's' : ''} à offrir`
                  : 'Écrins Essentiel, Premium & Prestige'}
              </div>
              <Link href="/coffret" className="btn-primary text-xs">
                <Gift className="h-4 w-4" />
                <span>Composer un coffret</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Coffrets Preview */}
      {coffrets.length > 0 && (
        <section className="py-12 reveal-section">
          <div className="container-x">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {coffrets.slice(0, 3).map((coffret) => (
                <Link
                  key={coffret.id}
                  href="/coffret"
                  className="card card-hover p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="eyebrow">{coffret.tier}</span>
                      {coffret.savings > 0 && (
                        <span className="rounded-full bg-[var(--gold)]/15 px-2.5 py-0.5 text-[11px] font-medium text-[var(--gold)]">
                          Économisez {formatFcfa(coffret.savings, s.currency)}
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif text-2xl text-[var(--ink)] mt-2">
                      {coffret.nom}
                    </h3>
                    <p className="text-xs text-[var(--ink-muted)] mt-1.5 line-clamp-2">
                      {coffret.items.map((item) => item.nom).join(' · ')}
                    </p>
                  </div>

                  <div className="flex items-baseline justify-between pt-3 border-t border-[var(--border)]">
                    <span className="text-base font-semibold text-[var(--gold)]">
                      {formatFcfa(coffret.price, s.currency)}
                    </span>
                    {coffret.compareAt && coffret.compareAt > coffret.price && (
                      <span className="text-xs text-[var(--ink-soft)] line-through">
                        {formatFcfa(coffret.compareAt, s.currency)}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Brand Story & Loyalty */}
      <section className="py-16 sm:py-20 reveal-section border-t border-[var(--border)] bg-[var(--bg-elev)]/45">
        <div className="container-x grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="eyebrow">Histoire &amp; Racines</span>
            <h2 className="display text-3xl sm:text-5xl">
              Malado, dite Ama
            </h2>
            <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
              En poular, « Malado » signifie celle ou celui à qui la chance sourit.
              Fondée à Dakar, la Maison dessine des montres et accessoires pensés
              pour traverser les méridiens — du Point E jusqu’aux poignets de la
              diaspora à Paris, Montréal ou Abidjan.
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-xs text-[var(--ink-muted)]">
              <div className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[var(--gold)]" />
                <span>{s.pickupAddress}</span>
              </div>
              <div className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[var(--gold)]" />
                <span>{s.pickupHours}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="card p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="eyebrow">Programme Fidélité</span>
                  <h3 className="font-serif text-2xl sm:text-3xl mt-1">
                    Le Cercle Malado
                  </h3>
                </div>
                <Award className="h-8 w-8 text-[var(--gold)] shrink-0" />
              </div>

              {s.loyaltyEnabled ? (
                <>
                  <p className="text-sm text-[var(--ink-muted)]">
                    Gagnez {s.loyaltyPointsPerAmount} point par tranche de{' '}
                    {formatFcfa(s.loyaltyAmountStep, s.currency)} d’achat. Chaque
                    point vous offre {formatFcfa(s.loyaltyPointValueFcfa, s.currency)}{' '}
                    de remise sur vos prochains garde-temps.
                  </p>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                      <div className="text-xs font-semibold text-[var(--ink)]">
                        Argent
                      </div>
                      <div className="text-[11px] text-[var(--gold)] mt-0.5">
                        {s.loyaltySilverMin}+ pts
                      </div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3">
                      <div className="text-xs font-semibold text-[var(--ink)]">
                        Or
                      </div>
                      <div className="text-[11px] text-[var(--gold)] mt-0.5">
                        {s.loyaltyGoldMin}+ pts
                      </div>
                    </div>
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                      <div className="text-xs font-semibold text-[var(--ink)]">
                        Platine
                      </div>
                      <div className="text-[11px] text-[var(--gold)] mt-0.5">
                        {s.loyaltyPlatinumMin}+ pts
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-sm text-[var(--ink-muted)]">
                  Rejoignez la Maison Malado pour suivre vos commandes et recevoir
                  les avant-premières des prochaines éditions limitées.
                </p>
              )}

              <Link href="/compte" className="btn-ghost text-xs">
                Accéder à mon espace fidélité
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Verified Reviews */}
      {s.reviewsEnabled && featuredReviews.length > 0 && (
        <section className="py-16 sm:py-20 reveal-section">
          <div className="container-x">
            <div className="mb-10">
              <span className="eyebrow">Témoignages</span>
              <h2 className="display text-3xl sm:text-5xl mt-2">
                Portée avec fierté
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredReviews.map((review) => (
                <article key={review.id} className="card p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-[var(--gold)]">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < review.rating ? 'fill-current' : 'opacity-25'
                          }`}
                        />
                      ))}
                    </div>
                    {review.isVerifiedPurchase && (
                      <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--sage)] font-medium">
                        Achat vérifié
                      </span>
                    )}
                  </div>

                  {review.title && (
                    <h3 className="font-serif text-xl text-[var(--ink)]">
                      {review.title}
                    </h3>
                  )}

                  <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                    « {review.comment} »
                  </p>

                  <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2 text-xs text-[var(--ink-soft)]">
                    <span>
                      {review.authorName}
                      {review.authorCity ? ` · ${review.authorCity}` : ''}
                    </span>
                    {review.produit && (
                      <Link
                        href={`/produit/${review.produit.slug}`}
                        className="text-[var(--gold)] hover:underline truncate max-w-[140px]"
                      >
                        {review.produit.nom}
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Product types quick taxonomy strip */}
      <section className="pb-14">
        <div className="container-x flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--ink-soft)]">
          {Object.entries(PRODUCT_TYPE_LABELS).slice(0, 6).map(([type, label]) => (
            <Link
              key={type}
              href={`/boutique?type=${type}`}
              className="chip text-[11px]"
            >
              {label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
