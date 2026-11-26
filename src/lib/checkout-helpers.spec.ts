import { describe, expect, it } from 'vitest';
import {
  buildCreateOrderPayload,
  computeLoyaltyDiscountPreview,
  computeMaxRedeemablePoints,
  resolveEffectiveDeliveryMode,
  sanitizeOptionalText,
} from '@/lib/checkout-helpers';
import type { CartItem } from '@/stores/useCartStore';

describe('checkout-helpers', () => {
  it('sanitizes empty optional text into undefined for strict API DTOs', () => {
    expect(sanitizeOptionalText('')).toBeUndefined();
    expect(sanitizeOptionalText('   ')).toBeUndefined();
    expect(sanitizeOptionalText(null)).toBeUndefined();
    expect(sanitizeOptionalText('  Dakar Plateau  ')).toBe('Dakar Plateau');
  });

  it('builds Senegal delivery payload stripping empty optional fields', () => {
    const items: CartItem[] = [
      {
        key: 'product:p1',
        kind: 'product',
        produitId: 'p1',
        nom: 'Malado Fusion Or',
        slug: 'malado-fusion-or',
        unitPrice: 75000,
        compareAt: null,
        imageUrl: '/brand/hero-fusion.webp',
        quantite: 2,
        customization: { inscription: 'AMADOU' },
      },
      {
        key: 'coffret:c1',
        kind: 'coffret',
        coffretId: 'c1',
        nom: 'Coffret Soleil',
        slug: 'coffret-soleil',
        tier: 'PREMIUM',
        unitPrice: 95000,
        compareAt: 110000,
        imageUrl: '/brand/hero-fusion.webp',
        quantite: 1,
      },
    ];

    const payload = buildCreateOrderPayload(items, {
      deliveryMode: 'DELIVERY',
      regionId: 'reg-dakar',
      departmentId: 'dept-dakar',
      cityId: '',
      shippingZoneId: '',
      country: 'sn',
      customerName: 'Fatou Ndiaye',
      customerPhone: '+221771234567',
      customerEmail: '   ',
      address: 'Almadies, Dakar',
      paymentMethod: 'WAVE',
      promoCode: ' dakar10 ',
      redeemLoyaltyPoints: 0,
    });

    expect(payload).toEqual({
      products: [
        {
          produitId: 'p1',
          quantite: 2,
          customization: { inscription: 'AMADOU' },
        },
      ],
      coffrets: [{ coffretId: 'c1', quantite: 1 }],
      deliveryMode: 'DELIVERY',
      regionId: 'reg-dakar',
      departmentId: 'dept-dakar',
      country: 'SN',
      customerName: 'Fatou Ndiaye',
      customerPhone: '+221771234567',
      address: 'Almadies, Dakar',
      paymentMethod: 'WAVE',
      promoCode: 'DAKAR10',
    });
    expect(payload).not.toHaveProperty('customerEmail');
    expect(payload).not.toHaveProperty('cityId');
    expect(payload).not.toHaveProperty('shippingZoneId');
    expect(payload).not.toHaveProperty('redeemLoyaltyPoints');
  });

  it('omits Senegal location IDs on PICKUP and international diaspora orders', () => {
    const items: CartItem[] = [
      {
        key: 'custom-coffret:PRESTIGE:p1x1:',
        kind: 'custom-coffret',
        nom: 'Coffret Sur Mesure PRESTIGE',
        tier: 'PRESTIGE',
        items: [
          {
            produitId: 'p1',
            nom: 'Montre Gorée',
            unitPrice: 60000,
            imageUrl: '/brand/hero-fusion.webp',
            quantite: 1,
          },
        ],
        unitPrice: 72000,
        compareAt: null,
        discountPercent: 0,
        tierSupplement: 12000,
        giftMessage: 'Bon anniversaire',
        imageUrl: '/brand/hero-fusion.webp',
        quantite: 1,
      },
    ];

    const pickupPayload = buildCreateOrderPayload(items, {
      deliveryMode: 'PICKUP',
      regionId: 'reg-dakar',
      shippingZoneId: 'zone-1',
      country: 'SN',
      customerName: 'Moussa Ba',
      customerPhone: '+221780001122',
      address: 'Point E',
      paymentMethod: 'COD',
    });

    expect(pickupPayload.deliveryMode).toBe('PICKUP');
    expect(pickupPayload).not.toHaveProperty('regionId');
    expect(pickupPayload).not.toHaveProperty('shippingZoneId');
    expect(pickupPayload).not.toHaveProperty('address');
    expect(pickupPayload.customCoffrets).toHaveLength(1);

    const francePayload = buildCreateOrderPayload(items, {
      deliveryMode: 'DELIVERY',
      regionId: 'reg-dakar',
      country: 'FR',
      customerName: 'Awa Diop',
      customerPhone: '+33612345678',
      address: '14 Rue de Rivoli, Paris',
      paymentMethod: 'CARD',
    });

    expect(francePayload.country).toBe('FR');
    expect(francePayload).not.toHaveProperty('regionId');
    expect(francePayload.address).toBe('14 Rue de Rivoli, Paris');
  });

  it('computes loyalty caps and effective delivery fallback cleanly', () => {
    expect(
      computeMaxRedeemablePoints({
        availablePoints: 500,
        subtotalAfterPromo: 10000,
        pointValueFcfa: 25,
        loyaltyEnabled: true,
      }),
    ).toBe(400);

    expect(
      computeLoyaltyDiscountPreview({
        requestedPoints: 999,
        availablePoints: 200,
        subtotalAfterPromo: 50000,
        pointValueFcfa: 25,
        loyaltyEnabled: true,
      }),
    ).toEqual({ pointsUsed: 200, discountFcfa: 5000 });

    expect(
      resolveEffectiveDeliveryMode('DELIVERY', {
        deliveryEnabled: false,
        pickupEnabled: true,
      }),
    ).toBe('PICKUP');
  });
});
