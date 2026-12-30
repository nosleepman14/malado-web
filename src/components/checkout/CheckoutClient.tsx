'use client';

import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  CreditCard,
  Gift,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { ApiError, storefrontApi } from '@/lib/api/client';
import {
  buildCreateOrderPayload,
  computeCartSubtotal,
  computeLoyaltyDiscountPreview,
  computeMaxRedeemablePoints,
  resolveEffectiveDeliveryMode,
} from '@/lib/checkout-helpers';
import { formatFcfa, PAYMENT_METHOD_META } from '@/lib/format';
import { useCartStore } from '@/stores/useCartStore';
import { useCustomerAuthStore } from '@/stores/useCustomerAuthStore';
import type {
  DeliveryMode,
  PaymentMethod,
  PromoValidationResult,
  SenegalRegion,
  ShippingQuoteResult,
  ShippingZone,
} from '@/types/storefront';

const emptySubscribe = () => () => {};

const COUNTRY_OPTIONS = [
  { code: 'SN', label: 'Sénégal' },
  { code: 'FR', label: 'France' },
  { code: 'US', label: 'États-Unis' },
  { code: 'CA', label: 'Canada' },
  { code: 'CI', label: 'Côte d’Ivoire' },
  { code: 'MA', label: 'Maroc' },
  { code: 'BE', label: 'Belgique' },
  { code: 'GB', label: 'Royaume-Uni' },
  { code: 'ES', label: 'Espagne' },
  { code: 'IT', label: 'Italie' },
];

interface CheckoutClientProps {
  locationsTree: SenegalRegion[];
  shippingZones: ShippingZone[];
}

export function CheckoutClient({
  locationsTree,
  shippingZones,
}: CheckoutClientProps) {
  const router = useRouter();
  const { settings } = useStorefront();
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);
  const user = useCustomerAuthStore((s) => s.user);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const defaultMode = resolveEffectiveDeliveryMode(
    settings.deliveryEnabled ? 'DELIVERY' : 'PICKUP',
    settings,
  );

  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>(defaultMode);
  const [country, setCountry] = useState(
    () => user?.profile?.country || 'SN',
  );
  const [regionId, setRegionId] = useState(
    () => locationsTree[0]?.id ?? '',
  );
  const [departmentId, setDepartmentId] = useState(
    () => locationsTree[0]?.departments[0]?.id ?? '',
  );
  const [cityId, setCityId] = useState(
    () => locationsTree[0]?.departments[0]?.cities[0]?.id ?? '',
  );
  const [shippingZoneId, setShippingZoneId] = useState('');

  const [customerName, setCustomerName] = useState(() =>
    [user?.profile?.firstName, user?.profile?.lastName]
      .filter(Boolean)
      .join(' '),
  );
  const [customerPhone, setCustomerPhone] = useState(() => user?.phone ?? '');
  const [customerEmail, setCustomerEmail] = useState(() => user?.email ?? '');
  const [address, setAddress] = useState(() => user?.profile?.address ?? '');
  const [isGiftForOther, setIsGiftForOther] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  const [notes, setNotes] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    () => settings.enabledPaymentMethods[0] ?? 'WAVE',
  );

  const [promoInput, setPromoInput] = useState('');
  const [promoResult, setPromoResult] = useState<PromoValidationResult | null>(
    null,
  );
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoBusy, setPromoBusy] = useState(false);

  const [redeemPoints, setRedeemPoints] = useState(0);
  const [quote, setQuote] = useState<ShippingQuoteResult | null>(null);
  const [quoteBusy, setQuoteBusy] = useState(false);

  const [submitBusy, setSubmitBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const subtotal = computeCartSubtotal(items);

  useEffect(() => {
    const cleanEmail = customerEmail.trim();
    const cleanPhone = customerPhone.trim();
    if (items.length === 0 || (!cleanEmail.includes('@') && cleanPhone.length < 8)) {
      return;
    }
    const sessionKey = useCartStore.getState().sessionKey;
    if (!sessionKey) return;
    const timer = window.setTimeout(() => {
      void storefrontApi
        .syncCart({
          sessionKey,
          customerName: customerName.trim() || undefined,
          customerEmail: cleanEmail.includes('@') ? cleanEmail : undefined,
          customerPhone: cleanPhone.length >= 8 ? cleanPhone : undefined,
          items: items.map((item) => ({
            nom: item.nom,
            quantite: item.quantite,
            unitPrice: item.unitPrice,
          })),
          subtotalAmount: subtotal,
        })
        .catch(() => undefined);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [customerEmail, customerName, customerPhone, items, subtotal]);
  const promoDiscount = promoResult?.discountAmount ?? 0;
  const subtotalAfterPromo = Math.max(0, subtotal - promoDiscount);

  const availableLoyaltyPoints = user?.profile?.loyaltyPoints ?? 0;
  const maxRedeemable = computeMaxRedeemablePoints({
    availablePoints: availableLoyaltyPoints,
    subtotalAfterPromo,
    pointValueFcfa: settings.loyaltyPointValueFcfa,
    loyaltyEnabled: settings.loyaltyEnabled,
  });

  const loyaltyPreview = computeLoyaltyDiscountPreview({
    requestedPoints: redeemPoints,
    availablePoints: availableLoyaltyPoints,
    subtotalAfterPromo,
    pointValueFcfa: settings.loyaltyPointValueFcfa,
    loyaltyEnabled: settings.loyaltyEnabled,
  });

  const selectedRegion = useMemo(
    () => locationsTree.find((r) => r.id === regionId) ?? null,
    [locationsTree, regionId],
  );
  const departments = useMemo(
    () => selectedRegion?.departments ?? [],
    [selectedRegion],
  );
  const selectedDepartment = useMemo(
    () => departments.find((d) => d.id === departmentId) ?? null,
    [departments, departmentId],
  );
  const cities = useMemo(
    () => selectedDepartment?.cities ?? [],
    [selectedDepartment],
  );

  const handleRegionChange = (nextRegionId: string) => {
    setRegionId(nextRegionId);
    const nextRegion = locationsTree.find((r) => r.id === nextRegionId);
    const firstDept = nextRegion?.departments[0];
    setDepartmentId(firstDept?.id ?? '');
    setCityId(firstDept?.cities[0]?.id ?? '');
  };

  const handleDepartmentChange = (nextDeptId: string) => {
    setDepartmentId(nextDeptId);
    const dept = departments.find((d) => d.id === nextDeptId);
    setCityId(dept?.cities[0]?.id ?? '');
  };

  useEffect(() => {
    if (!mounted || items.length === 0) return;

    let cancelled = false;
    const runQuote = async () => {
      setQuoteBusy(true);
      try {
        const res = await storefrontApi.quoteShipping({
          deliveryMode,
          ...(deliveryMode === 'DELIVERY'
            ? {
                country,
                ...(shippingZoneId ? { shippingZoneId } : {}),
                ...(country === 'SN' && regionId ? { regionId } : {}),
                ...(country === 'SN' && departmentId ? { departmentId } : {}),
                ...(country === 'SN' && cityId ? { cityId } : {}),
              }
            : {}),
          itemsSubtotal: subtotalAfterPromo,
        });
        if (!cancelled) {
          setQuote(res);
          if (
            deliveryMode === 'DELIVERY' &&
            !res.allowCod &&
            paymentMethod === 'COD'
          ) {
            const fallbackOnline = settings.enabledPaymentMethods.find(
              (m) => m !== 'COD',
            );
            if (fallbackOnline) setPaymentMethod(fallbackOnline);
          }
        }
      } catch {
        if (!cancelled) setQuote(null);
      } finally {
        if (!cancelled) setQuoteBusy(false);
      }
    };

    const timer = window.setTimeout(() => {
      void runQuote();
    }, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    mounted,
    items.length,
    deliveryMode,
    country,
    regionId,
    departmentId,
    cityId,
    shippingZoneId,
    subtotalAfterPromo,
    paymentMethod,
    settings.enabledPaymentMethods,
  ]);

  if (!mounted) {
    return (
      <div className="container-x py-16 text-center text-sm text-[var(--ink-muted)]">
        Chargement de votre commande...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-x py-20 text-center max-w-md mx-auto space-y-4">
        <div className="h-14 w-14 rounded-full border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--gold)] mx-auto">
          <ShoppingBag className="h-6 w-6" />
        </div>
        <h1 className="display text-4xl">Votre panier est vide</h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Ajoutez une montre ou composez un coffret avant de finaliser votre
          commande.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Link href="/boutique" className="btn-primary text-xs">
            Parcourir la boutique
          </Link>
          <Link href="/coffret" className="btn-ghost text-xs">
            Coffrets
          </Link>
        </div>
      </div>
    );
  }

  const shippingFee = quote?.fee ?? 0;
  const grandTotal = Math.max(
    0,
    subtotalAfterPromo - loyaltyPreview.discountFcfa + shippingFee,
  );

  const visiblePaymentMethods = settings.enabledPaymentMethods.filter((m) => {
    if (m === 'COD' && deliveryMode === 'DELIVERY' && quote && !quote.allowCod) {
      return false;
    }
    return true;
  });

  const handleApplyPromo = async () => {
    if (!promoInput.trim()) return;
    setPromoBusy(true);
    setPromoError(null);
    try {
      const res = await storefrontApi.validatePromoCode({
        code: promoInput.trim().toUpperCase(),
        orderAmount: subtotal,
      });
      setPromoResult(res);
    } catch (err) {
      setPromoResult(null);
      setPromoError(
        err instanceof ApiError ? err.message : 'Code promo invalide.',
      );
    } finally {
      setPromoBusy(false);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!customerName.trim() || !customerPhone.trim()) {
      setSubmitError('Veuillez renseigner votre nom complet et votre téléphone.');
      return;
    }

    if (deliveryMode === 'DELIVERY' && !address.trim()) {
      setSubmitError('Veuillez préciser votre adresse ou quartier de livraison.');
      return;
    }

    setSubmitBusy(true);
    try {
      const payload = buildCreateOrderPayload(items, {
        deliveryMode,
        shippingZoneId: shippingZoneId || undefined,
        regionId: country === 'SN' ? regionId || undefined : undefined,
        departmentId: country === 'SN' ? departmentId || undefined : undefined,
        cityId: country === 'SN' ? cityId || undefined : undefined,
        country,
        customerName,
        customerPhone,
        customerEmail,
        address,
        recipientName: isGiftForOther ? recipientName : undefined,
        recipientPhone: isGiftForOther ? recipientPhone : undefined,
        giftMessage,
        paymentMethod,
        promoCode: promoResult?.code,
        redeemLoyaltyPoints: loyaltyPreview.pointsUsed,
        notes,
      });

      const order = await storefrontApi.createOrder(payload);
      const cartSessionKey = useCartStore.getState().sessionKey;
      if (cartSessionKey) {
        void storefrontApi.markCartConverted(cartSessionKey).catch(() => undefined);
      }

      if (paymentMethod !== 'COD') {
        try {
          const payment = await storefrontApi.initiatePayment({
            commandeId: order.id,
            method: paymentMethod,
          });
          clearCart();
          if (payment.checkoutUrl) {
            window.location.href = payment.checkoutUrl;
            return;
          }
        } catch {
          clearCart();
          router.push(
            `/checkout/success?order=${encodeURIComponent(order.orderNumber)}&id=${encodeURIComponent(order.id)}&pendingPay=1`,
          );
          return;
        }
      }

      clearCart();
      const waQuery = order.whatsappUrl
        ? `&wa=${encodeURIComponent(order.whatsappUrl)}`
        : '';
      router.push(
        `/checkout/success?order=${encodeURIComponent(order.orderNumber)}&id=${encodeURIComponent(order.id)}${waQuery}`,
      );
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? err.message
          : 'Une erreur est survenue lors de la validation.',
      );
    } finally {
      setSubmitBusy(false);
    }
  };

  return (
    <div className="container-x py-6 sm:py-14 pb-24 lg:pb-14">
      <div className="mb-6 sm:mb-8">
        <span className="eyebrow">Finalisation</span>
        <h1 className="display text-3xl sm:text-5xl mt-1.5 sm:mt-2">
          Votre Commande
        </h1>
      </div>

      {/* Mobile Order Summary Accordion */}
      <div className="lg:hidden card p-4 mb-6 space-y-3">
        <button
          type="button"
          onClick={() => setMobileCartOpen((prev) => !prev)}
          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--gold)]">
            <ShoppingBag className="h-4 w-4" />
            <span>
              {mobileCartOpen ? 'Masquer le résumé' : 'Voir votre sélection'} (
              {items.reduce((s, i) => s + i.quantite, 0)})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[var(--ink)]">
              {formatFcfa(grandTotal, settings.currency)}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[var(--ink-muted)] transition-transform ${
                mobileCartOpen ? 'rotate-180' : ''
              }`}
            />
          </div>
        </button>

        {mobileCartOpen && (
          <div className="pt-3 border-t border-[var(--border)] space-y-2 text-xs">
            {items.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-2"
              >
                <span className="text-[var(--ink-muted)] truncate">
                  {item.quantite}× {item.nom}
                </span>
                <span className="font-medium shrink-0">
                  {formatFcfa(item.unitPrice * item.quantite, settings.currency)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmitOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Delivery Mode */}
          <div className="card p-6 space-y-4">
            <span className="eyebrow">1. Mode de réception</span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {settings.deliveryEnabled && (
                <button
                  type="button"
                  onClick={() => setDeliveryMode('DELIVERY')}
                  className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                    deliveryMode === 'DELIVERY'
                      ? 'border-[var(--gold)] bg-[var(--gold)]/10'
                      : 'border-[var(--border)] bg-[var(--surface)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Truck className="h-5 w-5 text-[var(--gold)]" />
                    {deliveryMode === 'DELIVERY' && (
                      <Check className="h-4 w-4 text-[var(--gold)]" />
                    )}
                  </div>
                  <div className="font-serif text-xl mt-2">
                    Livraison à domicile
                  </div>
                  <p className="text-xs text-[var(--ink-muted)] mt-1">
                    Dakar, toutes régions du Sénégal &amp; Diaspora
                  </p>
                </button>
              )}

              {settings.pickupEnabled && (
                <button
                  type="button"
                  onClick={() => setDeliveryMode('PICKUP')}
                  className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                    deliveryMode === 'PICKUP'
                      ? 'border-[var(--gold)] bg-[var(--gold)]/10'
                      : 'border-[var(--border)] bg-[var(--surface)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Store className="h-5 w-5 text-[var(--gold)]" />
                    {deliveryMode === 'PICKUP' && (
                      <Check className="h-4 w-4 text-[var(--gold)]" />
                    )}
                  </div>
                  <div className="font-serif text-xl mt-2">
                    Retrait au Salon
                  </div>
                  <p className="text-xs text-[var(--ink-muted)] mt-1">
                    Gratuit · {settings.pickupAddress}
                  </p>
                </button>
              )}
            </div>

            {deliveryMode === 'PICKUP' ? (
              <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 text-xs text-[var(--ink-muted)] flex items-start gap-3">
                <MapPin className="h-4 w-4 text-[var(--gold)] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[var(--ink)]">
                    {settings.pickupAddress}
                  </div>
                  <div className="mt-0.5">{settings.pickupHours}</div>
                </div>
              </div>
            ) : (
              <div className="space-y-4 pt-2 border-t border-[var(--border)]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="checkout-country" className="label">
                      Pays de livraison
                    </label>
                    <select
                      id="checkout-country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="input"
                    >
                      {COUNTRY_OPTIONS.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {shippingZones.length > 0 && (
                    <div>
                      <label htmlFor="checkout-zone" className="label">
                        Zone tarifaire (optionnel)
                      </label>
                      <select
                        id="checkout-zone"
                        value={shippingZoneId}
                        onChange={(e) => setShippingZoneId(e.target.value)}
                        className="input"
                      >
                        <option value="">Calcul automatique selon zone</option>
                        {shippingZones.map((zone) => (
                          <option key={zone.id} value={zone.id}>
                            {zone.name} ({formatFcfa(zone.fee, settings.currency)})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {country === 'SN' && locationsTree.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="checkout-region" className="label">
                        Région
                      </label>
                      <select
                        id="checkout-region"
                        value={regionId}
                        onChange={(e) => handleRegionChange(e.target.value)}
                        className="input"
                      >
                        {locationsTree.map((reg) => (
                          <option key={reg.id} value={reg.id}>
                            {reg.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="checkout-dept" className="label">
                        Département
                      </label>
                      <select
                        id="checkout-dept"
                        value={departmentId}
                        onChange={(e) => handleDepartmentChange(e.target.value)}
                        className="input"
                      >
                        {departments.map((dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="checkout-city" className="label">
                        Ville / Commune
                      </label>
                      <select
                        id="checkout-city"
                        value={cityId}
                        onChange={(e) => setCityId(e.target.value)}
                        className="input"
                      >
                        <option value="">Autre / Toute la zone</option>
                        {cities.map((city) => (
                          <option key={city.id} value={city.id}>
                            {city.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="checkout-address" className="label">
                    Adresse ou point de repère (sans code postal requis)
                  </label>
                  <input
                    id="checkout-address"
                    type="text"
                    autoComplete="street-address"
                    required={deliveryMode === 'DELIVERY'}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Ex. Almadies, près du rond-point Ngor / Villa 12"
                    className="input"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 2. Customer Info */}
          <div className="card p-6 space-y-4">
            <span className="eyebrow">2. Vos coordonnées</span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="checkout-name" className="label">
                  Nom complet
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Prénom & Nom"
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="checkout-phone" className="label">
                  Téléphone WhatsApp
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+221 77 000 00 00"
                  className="input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="checkout-email" className="label">
                Adresse e-mail (optionnel — recommandé pour suivi)
              </label>
              <input
                id="checkout-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="vous@exemple.com"
                className="input"
              />
            </div>

            <div className="pt-2 border-t border-[var(--border)] space-y-3">
              <label className="inline-flex items-center gap-2.5 text-sm text-[var(--ink-muted)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isGiftForOther}
                  onChange={(e) => setIsGiftForOther(e.target.checked)}
                  className="accent-[var(--gold)]"
                />
                <Gift className="h-4 w-4 text-[var(--gold)]" />
                <span>Offrir à un destinataire différent (Diaspora / Cadeau)</span>
              </label>

              {isGiftForOther && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Nom du destinataire"
                    className="input"
                  />
                  <input
                    type="tel"
                    inputMode="tel"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="Téléphone du destinataire"
                    className="input"
                  />
                </div>
              )}

              <div>
                <label htmlFor="checkout-gift-msg" className="label">
                  Message cadeau ou instruction livreur (optionnel)
                </label>
                <input
                  id="checkout-gift-msg"
                  type="text"
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  placeholder="Carte cadeau personnalisée..."
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="checkout-notes" className="label">
                  Note interne (optionnel)
                </label>
                <input
                  id="checkout-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Créneau souhaité, appel avant passage..."
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* 3. Payment Method */}
          <div className="card p-6 space-y-4">
            <span className="eyebrow">3. Moyen de paiement</span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visiblePaymentMethods.map((method) => {
                const meta = PAYMENT_METHOD_META[method];
                const active = paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                      active
                        ? 'border-[var(--gold)] bg-[var(--gold)]/10'
                        : 'border-[var(--border)] bg-[var(--surface)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--ink)]">
                        {meta.label}
                      </span>
                      <span className="text-[10px] uppercase tracking-wider text-[var(--gold)]">
                        {meta.badge}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ink-muted)] mt-1">
                      {meta.hint}
                    </p>
                  </button>
                );
              })}
            </div>

            {deliveryMode === 'DELIVERY' && quote && !quote.allowCod && (
              <p className="text-xs text-[var(--ink-soft)]">
                Le paiement à réception n’est pas proposé pour cette zone ;
                utilisez Wave, Orange Money, Mixx by Yas ou Carte bancaire.
              </p>
            )}
          </div>
        </div>

        {/* Right Summary */}
        <aside className="lg:col-span-5 card p-6 space-y-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Récapitulatif</span>
            <CreditCard className="h-4 w-4 text-[var(--gold)]" />
          </div>

          <ul className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {items.map((item) => (
              <li key={item.key} className="flex items-center gap-3 text-xs">
                <div className="relative h-12 w-12 rounded-lg overflow-hidden bg-[var(--bg-elev-2)] shrink-0">
                  <Image
                    src={item.imageUrl || '/brand/hero-fusion.webp'}
                    alt={item.nom}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-[var(--ink)] truncate">
                    {item.quantite}× {item.nom}
                  </div>
                  {item.kind === 'product' && item.customization && (
                    <div className="text-[11px] text-[var(--gold)] truncate mt-0.5">
                      {item.customization.inscription
                        ? `Gravure : « ${item.customization.inscription} »`
                        : item.customization.note ?? 'Personnalisé Atelier 3D'}
                    </div>
                  )}
                </div>
                <div className="font-semibold text-[var(--ink)] shrink-0">
                  {formatFcfa(item.unitPrice * item.quantite, settings.currency)}
                </div>
              </li>
            ))}
          </ul>

          {/* Promo Code */}
          <div className="pt-4 border-t border-[var(--border)] space-y-2">
            <label htmlFor="promo-code" className="label">
              Code promotionnel
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="h-3.5 w-3.5 text-[var(--ink-soft)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="promo-code"
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="EX. MALADO10"
                  className="input !pl-9 !py-2.5 text-xs uppercase"
                />
              </div>
              {promoResult ? (
                <button
                  type="button"
                  onClick={() => {
                    setPromoResult(null);
                    setPromoInput('');
                  }}
                  aria-label="Retirer le code promo"
                  className="btn-ghost !py-2 !px-3 text-xs"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={promoBusy || !promoInput.trim()}
                  onClick={handleApplyPromo}
                  className="btn-ghost !py-2 !px-4 text-xs"
                >
                  {promoBusy ? '...' : 'Appliquer'}
                </button>
              )}
            </div>
            {promoError && (
              <p className="text-xs text-[var(--terracotta)]">{promoError}</p>
            )}
            {promoResult && (
              <p className="text-xs text-[var(--sage)]">
                Code {promoResult.code} appliqué (-
                {formatFcfa(promoResult.discountAmount, settings.currency)})
              </p>
            )}
          </div>

          {/* Loyalty Redemption */}
          {settings.loyaltyEnabled && user && maxRedeemable > 0 && (
            <div className="pt-3 border-t border-[var(--border)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-[var(--gold)] font-medium">
                  <Award className="h-3.5 w-3.5" />
                  Points fidélité ({availableLoyaltyPoints} disponibles)
                </span>
                <span className="text-[var(--ink-muted)]">
                  -{formatFcfa(loyaltyPreview.discountFcfa, settings.currency)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={maxRedeemable}
                value={redeemPoints}
                onChange={(e) => setRedeemPoints(Number(e.target.value))}
                className="w-full accent-[var(--gold)]"
                aria-label="Utiliser mes points fidélité"
              />
            </div>
          )}

          {/* Totals */}
          <div className="pt-4 border-t border-[var(--border)] space-y-2 text-xs">
            <div className="flex justify-between text-[var(--ink-muted)]">
              <span>Sous-total articles</span>
              <span>{formatFcfa(subtotal, settings.currency)}</span>
            </div>

            {promoDiscount > 0 && (
              <div className="flex justify-between text-[var(--sage)]">
                <span>Code promo</span>
                <span>-{formatFcfa(promoDiscount, settings.currency)}</span>
              </div>
            )}

            {loyaltyPreview.discountFcfa > 0 && (
              <div className="flex justify-between text-[var(--sage)]">
                <span>Remise fidélité ({loyaltyPreview.pointsUsed} pts)</span>
                <span>
                  -{formatFcfa(loyaltyPreview.discountFcfa, settings.currency)}
                </span>
              </div>
            )}

            <div className="flex justify-between text-[var(--ink-muted)]">
              <span>
                {deliveryMode === 'PICKUP'
                  ? 'Retrait au Salon'
                  : quote?.shippingZoneName
                    ? `Livraison · ${quote.shippingZoneName}`
                    : 'Livraison estimée'}
              </span>
              <span>
                {quoteBusy
                  ? 'Calcul...'
                  : shippingFee === 0
                    ? 'Offerte'
                    : formatFcfa(shippingFee, settings.currency)}
              </span>
            </div>

            {quote?.delayLabel && (
              <div className="text-[11px] text-[var(--ink-soft)] text-right">
                Délai estimé : {quote.delayLabel}
              </div>
            )}

            <div className="flex items-baseline justify-between pt-3 border-t border-[var(--border)]">
              <span className="text-sm font-medium text-[var(--ink)]">
                Total à régler
              </span>
              <span className="text-2xl font-semibold text-[var(--gold)]">
                {formatFcfa(grandTotal, settings.currency)}
              </span>
            </div>
          </div>

          {submitError && (
            <div className="rounded-xl border border-[var(--terracotta)]/40 bg-[var(--terracotta)]/10 p-3 text-xs text-[var(--ink)]">
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitBusy}
            className="btn-primary w-full"
          >
            <span>
              {submitBusy ? 'Validation en cours...' : 'Confirmer ma commande'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <p className="text-[11px] text-[var(--ink-soft)] flex items-center justify-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--gold)]" />
            <span>Paiement sécurisé · Confirmation immédiate</span>
          </p>
        </aside>
      </form>
    </div>
  );
}
