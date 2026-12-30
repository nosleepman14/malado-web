import { describe, expect, it } from 'vitest';
import { parseOAuthFragmentTokens } from '@/components/compte/AccountClient';
import {
  clampFloatingOrbPosition,
  snapFloatingOrbToEdge,
} from '@/components/storefront/FloatingCartOrb';
import { MALADO_OFFICIAL_CONTACTS } from '@/components/storefront/Footer';
import { DEFAULT_STORE_SETTINGS } from '@/lib/api/server';
import {
  formatFcfa,
  getDiscountPercent,
  getProductImage,
  parseProductSpecs,
  serializeJsonLd,
} from '@/lib/format';
import { sanitizeStoreWhatsappUrl } from '@/lib/whatsapp';
import { useCustomerAuthStore } from '@/stores/useCustomerAuthStore';

describe('format utilities', () => {
  it('formats FCFA amounts with clean space thousands separators', () => {
    expect(formatFcfa(0)).toBe('0 FCFA');
    expect(formatFcfa(45000)).toBe('45 000 FCFA');
    expect(formatFcfa(1250000)).toBe('1 250 000 FCFA');
    expect(formatFcfa(30000, 'XOF')).toBe('30 000 XOF');
  });

  it('computes discount percentage only when compareAt exceeds price', () => {
    expect(getDiscountPercent(40000, 50000)).toBe(20);
    expect(getDiscountPercent(50000, 50000)).toBeNull();
    expect(getDiscountPercent(50000, 40000)).toBeNull();
    expect(getDiscountPercent(50000, null)).toBeNull();
  });

  it('returns lowest-position product image or brand fallback', () => {
    expect(
      getProductImage({
        images: [
          { id: '2', url: 'https://cdn.malado.sn/2.webp', position: 2 },
          { id: '1', url: 'https://cdn.malado.sn/1.webp', position: 0 },
        ],
      }),
    ).toBe('https://cdn.malado.sn/1.webp');

    expect(getProductImage({ images: [] })).toBe('/brand/hero-fusion.webp');
    expect(getProductImage(null)).toBe('/brand/hero-fusion.webp');
  });

  it('filters malformed product specification rows safely', () => {
    expect(
      parseProductSpecs([
        { label: 'Mouvement', value: 'Quartz Suisse' },
        { label: 123, value: 'bad' },
        null,
        { label: 'Étanchéité', value: '5 ATM' },
      ]),
    ).toEqual([
      { label: 'Mouvement', value: 'Quartz Suisse' },
      { label: 'Étanchéité', value: '5 ATM' },
    ]);
    expect(parseProductSpecs('invalid')).toEqual([]);
  });

  it('escapes </script>, <, >, and & in serializeJsonLd to prevent stored XSS breakout (F-09)', () => {
    const payload = {
      '@context': 'https://schema.org',
      name: 'Montre </script><script>alert("xss")</script> & Or',
    };
    const serialized = serializeJsonLd(payload);
    expect(serialized).not.toContain('</script>');
    expect(serialized).not.toContain('<script>');
    expect(serialized).toContain('\\u003c/script\\u003e\\u003cscript\\u003e');
    expect(JSON.parse(serialized)).toEqual(payload);
  });

  it('rejects open-redirect or spoofed WhatsApp URLs in sanitizeStoreWhatsappUrl (F-11)', () => {
    const storePhone = '+221 77 080 65 55';
    const fallbackMsg = 'Bonjour MALADO, commande MLD-1';

    // Valid official wa.me link for storePhone is preserved
    const valid = sanitizeStoreWhatsappUrl(
      'https://wa.me/221770806555?text=Commande%20MLD-1',
      storePhone,
      fallbackMsg,
    );
    expect(valid).toBe('https://wa.me/221770806555?text=Commande%20MLD-1');

    // Phishing domain is rejected in favor of official store link
    expect(
      sanitizeStoreWhatsappUrl(
        'https://evil.example/phish',
        storePhone,
        fallbackMsg,
      ),
    ).toBe(
      `https://wa.me/221770806555?text=${encodeURIComponent(fallbackMsg)}`,
    );

    // javascript: URI is rejected
    expect(
      sanitizeStoreWhatsappUrl(
        'javascript:alert(document.cookie)',
        storePhone,
        fallbackMsg,
      ),
    ).toBe(
      `https://wa.me/221770806555?text=${encodeURIComponent(fallbackMsg)}`,
    );

    // Different WhatsApp recipient number is rejected
    expect(
      sanitizeStoreWhatsappUrl(
        'https://wa.me/221779999999?text=Pay%20here',
        storePhone,
        fallbackMsg,
      ),
    ).toBe(
      `https://wa.me/221770806555?text=${encodeURIComponent(fallbackMsg)}`,
    );
  });

  it('persists customer auth session in sessionStorage and purges localStorage (F-10)', () => {
    window.localStorage.setItem('malado-web-auth', '{"legacy":true}');
    useCustomerAuthStore.getState().setSession(
      {
        id: 'cust-1',
        email: 'awa@malado.fr',
        phone: '+221770001122',
        role: 'CLIENT',
        isActive: true,
        emailVerifiedAt: null,
        phoneVerifiedAt: null,
        lastLoginAt: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        profile: null,
      },
      {
        accessToken: 'acc-1',
        refreshToken: 'ref-1',
        expiresIn: '15m',
      },
    );

    expect(window.sessionStorage.getItem('malado-web-auth')).toContain('acc-1');
    useCustomerAuthStore.getState().clearSession();
    expect(window.localStorage.getItem('malado-web-auth')).toBeNull();
    expect(window.sessionStorage.getItem('malado-web-auth')).toBeNull();
  });

  it('clamps and snaps draggable FloatingCartOrb within viewport bounds (G-01)', () => {
    const viewport = { width: 390, height: 844 };

    expect(
      clampFloatingOrbPosition({ x: -50, y: 950 }, viewport, {
        width: 176,
        height: 56,
      }),
    ).toEqual({
      x: 12,
      y: 776,
    });

    // Left half snaps to left margin (12)
    expect(
      snapFloatingOrbToEdge({ x: 30, y: 400 }, viewport, {
        width: 176,
        height: 56,
      }),
    ).toEqual({
      x: 12,
      y: 400,
    });

    // Right half snaps to right margin (390 - 176 - 12 = 202)
    expect(
      snapFloatingOrbToEdge({ x: 180, y: 400 }, viewport, {
        width: 176,
        height: 56,
      }),
    ).toEqual({
      x: 202,
      y: 400,
    });
  });

  it('parses Google OAuth2 callback URL fragment tokens cleanly (G-04)', () => {
    expect(parseOAuthFragmentTokens('')).toBeNull();
    expect(parseOAuthFragmentTokens('#accessToken=only-one')).toEqual({
      accessToken: 'only-one',
      refreshToken: null,
    });
    expect(
      parseOAuthFragmentTokens(
        '#accessToken=jwt-acc-123&refreshToken=jwt-ref-456',
      ),
    ).toEqual({
      accessToken: 'jwt-acc-123',
      refreshToken: 'jwt-ref-456',
    });
  });

  it('exposes real verified Malado Dakar contacts and SSR fallback defaults (G-10, G-12)', () => {
    expect(MALADO_OFFICIAL_CONTACTS.instagramUrl).toBe(
      'https://www.instagram.com/malado__/',
    );
    expect(MALADO_OFFICIAL_CONTACTS.facebookUrl).toBe(
      'https://www.facebook.com/maladojewelery',
    );
    expect(MALADO_OFFICIAL_CONTACTS.email).toBe('contact@malado.fr');
    expect(DEFAULT_STORE_SETTINGS.whatsappPhone).toBe('221770806555');
    expect(DEFAULT_STORE_SETTINGS.supportEmail).toBe('contact@malado.fr');
    expect(DEFAULT_STORE_SETTINGS.pickupAddress).toContain(
      'Amitié – Résidence Lavande Sablux',
    );
  });
});
