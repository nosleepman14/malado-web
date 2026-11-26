import type {
  CoffretTier,
  LoyaltyTier,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductGender,
  ProductSpec,
  ProductType,
  PublicProduct,
} from '@/types/storefront';

export function formatFcfa(amount: number | null | undefined, currency = 'FCFA'): string {
  const safe = Number.isFinite(amount) ? Math.round(Number(amount)) : 0;
  const formatted = safe
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} ${currency}`;
}

export function formatDateFr(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function getProductImage(
  product?: Pick<PublicProduct, 'images'> | null,
  index = 0,
): string {
  const images = product?.images ?? [];
  if (images.length === 0) return '/brand/hero-fusion.webp';
  const sorted = [...images].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  return sorted[index]?.url ?? sorted[0]?.url ?? '/brand/hero-fusion.webp';
}

export function parseProductSpecs(raw: unknown): ProductSpec[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (entry): entry is ProductSpec =>
      Boolean(entry) &&
      typeof entry === 'object' &&
      typeof (entry as ProductSpec).label === 'string' &&
      typeof (entry as ProductSpec).value === 'string',
  );
}

export function getDiscountPercent(
  price: number,
  compareAt?: number | null,
): number | null {
  if (!compareAt || compareAt <= price || price <= 0) return null;
  const pct = Math.round(((compareAt - price) / compareAt) * 100);
  return pct > 0 ? pct : null;
}

/**
 * Safely serializes structured data for inline <script type="application/ld+json">
 * by escaping `<`, `>`, `&`, and Unicode line separators so `</script>` sequences
 * can never break out of the script tag (F-09 / CWE-79).
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  MONTRE: 'Montre',
  BRACELET_MONTRE: 'Bracelet de montre',
  SAC: 'Sac',
  MAROQUINERIE: 'Maroquinerie',
  LUNETTES: 'Lunettes',
  CHAUSSURES: 'Chaussures',
  BIJOU: 'Bijou',
  COFFRET: 'Coffret',
  CARTE: 'Carte',
  CALENDRIER: 'Calendrier',
};

export const GENDER_LABELS: Record<ProductGender, string> = {
  ELLE: 'Pour Elle',
  LUI: 'Pour Lui',
  MIXTE: 'Mixte',
};

export const COFFRET_TIER_INFO: Record<
  CoffretTier,
  { label: string; subtitle: string; badge: string }
> = {
  ESSENTIEL: {
    label: 'Essentiel',
    subtitle: 'Écrin siglé Malado & carte de vœux calligraphiée',
    badge: 'Écrin Signature',
  },
  PREMIUM: {
    label: 'Premium',
    subtitle: 'Écrin bois précieux, pochette suédine & ruban doré',
    badge: 'Le plus choisi',
  },
  PRESTIGE: {
    label: 'Prestige',
    subtitle: 'Écrin cuir grainé, certificat gravé & service conciergerie',
    badge: 'Haute Maison',
  },
};

export const PAYMENT_METHOD_META: Record<
  PaymentMethod,
  { label: string; hint: string; badge: string }
> = {
  WAVE: {
    label: 'Wave',
    hint: 'Validation instantanée depuis votre application Wave Sénégal',
    badge: 'Mobile Money',
  },
  ORANGE_MONEY: {
    label: 'Orange Money',
    hint: 'Paiement sécurisé via Orange Money Sénégal',
    badge: 'Mobile Money',
  },
  YAS: {
    label: 'Mixx by Yas',
    hint: 'Règlement rapide via votre compte Mixx by Yas',
    badge: 'Mobile Money',
  },
  CARD: {
    label: 'Carte bancaire',
    hint: 'Visa / Mastercard · Diaspora & cartes internationales',
    badge: 'Visa · Mastercard',
  },
  COD: {
    label: 'Paiement à la livraison',
    hint: 'Réglez en espèces ou Mobile Money à réception',
    badge: 'À réception',
  },
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  NOUVELLE: 'Nouvelle',
  CONFIRMEE: 'Confirmée',
  LIVRAISON: 'En livraison',
  LIVREE: 'Livrée',
  ANNULEE: 'Annulée',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'En attente',
  PAID: 'Payée',
  FAILED: 'Échouée',
  REFUNDED: 'Remboursée',
};

export const LOYALTY_TIER_LABELS: Record<LoyaltyTier, string> = {
  BRONZE: 'Cercle Bronze',
  SILVER: 'Cercle Argent',
  GOLD: 'Cercle Or',
  PLATINUM: 'Cercle Platine',
};
