import type { CartItem } from '@/stores/useCartStore';
import type {
  CoffretTier,
  DeliveryMode,
  PaymentMethod,
  PublicStoreSettings,
} from '@/types/storefront';

export function sanitizeOptionalText(value?: string | null): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function computeCartSubtotal(items: readonly CartItem[]): number {
  return items.reduce((sum, item) => sum + item.unitPrice * item.quantite, 0);
}

export function resolveEffectiveDeliveryMode(
  requested: DeliveryMode,
  settings: Pick<PublicStoreSettings, 'deliveryEnabled' | 'pickupEnabled'>,
): DeliveryMode {
  if (requested === 'DELIVERY' && !settings.deliveryEnabled && settings.pickupEnabled) {
    return 'PICKUP';
  }
  if (requested === 'PICKUP' && !settings.pickupEnabled && settings.deliveryEnabled) {
    return 'DELIVERY';
  }
  return requested;
}

export function computeMaxRedeemablePoints(params: {
  availablePoints: number;
  subtotalAfterPromo: number;
  pointValueFcfa: number;
  loyaltyEnabled: boolean;
}): number {
  if (
    !params.loyaltyEnabled ||
    params.availablePoints <= 0 ||
    params.pointValueFcfa <= 0 ||
    params.subtotalAfterPromo <= 0
  ) {
    return 0;
  }
  const maxByOrder = Math.floor(params.subtotalAfterPromo / params.pointValueFcfa);
  return Math.max(0, Math.min(params.availablePoints, maxByOrder));
}

export function computeLoyaltyDiscountPreview(params: {
  requestedPoints: number;
  availablePoints: number;
  subtotalAfterPromo: number;
  pointValueFcfa: number;
  loyaltyEnabled: boolean;
}): { pointsUsed: number; discountFcfa: number } {
  const maxPts = computeMaxRedeemablePoints(params);
  const clamped = Math.max(0, Math.min(Math.floor(params.requestedPoints), maxPts));
  return {
    pointsUsed: clamped,
    discountFcfa: clamped * Math.max(0, params.pointValueFcfa),
  };
}

export interface OrderCheckoutFormValues {
  deliveryMode: DeliveryMode;
  shippingZoneId?: string;
  regionId?: string;
  departmentId?: string;
  cityId?: string;
  country: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  address?: string;
  recipientName?: string;
  recipientPhone?: string;
  giftMessage?: string;
  paymentMethod: PaymentMethod;
  promoCode?: string;
  redeemLoyaltyPoints?: number;
  notes?: string;
}

export interface CreateOrderRequestPayload {
  products?: Array<{
    produitId: string;
    quantite: number;
    customization?: {
      inscription?: string;
      wristSizeCm?: number;
      note?: string;
    };
  }>;
  coffrets?: Array<{
    coffretId: string;
    quantite: number;
  }>;
  customCoffrets?: Array<{
    tier: CoffretTier;
    items: Array<{ produitId: string; quantite: number }>;
    giftMessage?: string;
    quantite: number;
  }>;
  deliveryMode: DeliveryMode;
  shippingZoneId?: string;
  regionId?: string;
  departmentId?: string;
  cityId?: string;
  country: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  address?: string;
  recipientName?: string;
  recipientPhone?: string;
  giftMessage?: string;
  paymentMethod: PaymentMethod;
  promoCode?: string;
  redeemLoyaltyPoints?: number;
  notes?: string;
}

export function buildCreateOrderPayload(
  items: readonly CartItem[],
  form: OrderCheckoutFormValues,
): CreateOrderRequestPayload {
  const products = items
    .filter((entry) => entry.kind === 'product')
    .map((entry) => ({
      produitId: entry.produitId,
      quantite: entry.quantite,
      ...(entry.customization ? { customization: entry.customization } : {}),
    }));

  const coffrets = items
    .filter((entry) => entry.kind === 'coffret')
    .map((entry) => ({
      coffretId: entry.coffretId,
      quantite: entry.quantite,
    }));

  const customCoffrets = items
    .filter((entry) => entry.kind === 'custom-coffret')
    .map((entry) => ({
      tier: entry.tier,
      items: entry.items.map((component) => ({
        produitId: component.produitId,
        quantite: component.quantite,
      })),
      ...(sanitizeOptionalText(entry.giftMessage)
        ? { giftMessage: sanitizeOptionalText(entry.giftMessage) }
        : {}),
      quantite: entry.quantite,
    }));

  const isDelivery = form.deliveryMode === 'DELIVERY';
  const isSenegal = form.country.toUpperCase() === 'SN';
  const email = sanitizeOptionalText(form.customerEmail);
  const address = isDelivery ? sanitizeOptionalText(form.address) : undefined;
  const recipientName = sanitizeOptionalText(form.recipientName);
  const recipientPhone = sanitizeOptionalText(form.recipientPhone);
  const giftMessage = sanitizeOptionalText(form.giftMessage);
  const promoCode = sanitizeOptionalText(form.promoCode)?.toUpperCase();
  const notes = sanitizeOptionalText(form.notes);
  const shippingZoneId = isDelivery
    ? sanitizeOptionalText(form.shippingZoneId)
    : undefined;
  const regionId =
    isDelivery && isSenegal ? sanitizeOptionalText(form.regionId) : undefined;
  const departmentId =
    isDelivery && isSenegal
      ? sanitizeOptionalText(form.departmentId)
      : undefined;
  const cityId =
    isDelivery && isSenegal ? sanitizeOptionalText(form.cityId) : undefined;
  const redeemPoints =
    form.redeemLoyaltyPoints && form.redeemLoyaltyPoints > 0
      ? Math.floor(form.redeemLoyaltyPoints)
      : undefined;

  return {
    ...(products.length > 0 ? { products } : {}),
    ...(coffrets.length > 0 ? { coffrets } : {}),
    ...(customCoffrets.length > 0 ? { customCoffrets } : {}),
    deliveryMode: form.deliveryMode,
    ...(shippingZoneId ? { shippingZoneId } : {}),
    ...(regionId ? { regionId } : {}),
    ...(departmentId ? { departmentId } : {}),
    ...(cityId ? { cityId } : {}),
    country: form.country.trim().toUpperCase().slice(0, 2) || 'SN',
    customerName: form.customerName.trim(),
    customerPhone: form.customerPhone.trim(),
    ...(email ? { customerEmail: email } : {}),
    ...(address ? { address } : {}),
    ...(recipientName ? { recipientName } : {}),
    ...(recipientPhone ? { recipientPhone } : {}),
    ...(giftMessage ? { giftMessage } : {}),
    paymentMethod: form.paymentMethod,
    ...(promoCode ? { promoCode } : {}),
    ...(redeemPoints ? { redeemLoyaltyPoints: redeemPoints } : {}),
    ...(notes ? { notes } : {}),
  };
}
