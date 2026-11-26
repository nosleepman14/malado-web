import { beforeEach, describe, expect, it } from 'vitest';
import {
  selectCartCount,
  selectCartSubtotal,
  useCartStore,
} from '@/stores/useCartStore';

describe('useCartStore', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
    useCartStore.getState().setDrawerOpen(false);
  });

  it('separates customized products and increments identical items up to max 20', () => {
    const store = useCartStore.getState();

    store.addProduct({
      produitId: 'p1',
      nom: 'Malado Classic',
      slug: 'malado-classic',
      unitPrice: 50000,
      compareAt: null,
      imageUrl: '/brand/hero-fusion.webp',
      quantite: 2,
      customization: { inscription: 'DAKAR' },
    });

    store.addProduct({
      produitId: 'p1',
      nom: 'Malado Classic',
      slug: 'malado-classic',
      unitPrice: 50000,
      compareAt: null,
      imageUrl: '/brand/hero-fusion.webp',
      quantite: 1,
      customization: { inscription: 'SAINT-LOUIS' },
    });

    store.addProduct({
      produitId: 'p1',
      nom: 'Malado Classic',
      slug: 'malado-classic',
      unitPrice: 50000,
      compareAt: null,
      imageUrl: '/brand/hero-fusion.webp',
      quantite: 3,
      customization: { inscription: 'DAKAR' },
    });

    const items = useCartStore.getState().items;
    expect(items).toHaveLength(2);
    expect(selectCartCount(items)).toBe(6);
    expect(selectCartSubtotal(items)).toBe(300000);
    expect(useCartStore.getState().drawerOpen).toBe(true);

    store.updateQuantity(items[0].key, 50);
    expect(useCartStore.getState().items[0].quantite).toBe(20);

    store.updateQuantity(items[0].key, 0);
    expect(useCartStore.getState().items).toHaveLength(1);
  });

  it('supports pre-built and custom coffrets in cart totals', () => {
    const store = useCartStore.getState();

    store.addCoffret({
      coffretId: 'cof-1',
      nom: 'Duo Ébène',
      slug: 'duo-ebene',
      tier: 'PREMIUM',
      unitPrice: 120000,
      compareAt: 135000,
      imageUrl: '/brand/hero-fusion.webp',
      quantite: 1,
    });

    store.addCustomCoffret({
      tier: 'PRESTIGE',
      items: [
        {
          produitId: 'p1',
          nom: 'Montre A',
          unitPrice: 50000,
          imageUrl: '/brand/hero-fusion.webp',
          quantite: 2,
        },
      ],
      unitPrice: 102000,
      compareAt: 112000,
      discountPercent: 10,
      tierSupplement: 12000,
      giftMessage: 'Pour Papa',
      imageUrl: '/brand/hero-fusion.webp',
      quantite: 1,
    });

    const items = useCartStore.getState().items;
    expect(items).toHaveLength(2);
    expect(selectCartCount(items)).toBe(2);
    expect(selectCartSubtotal(items)).toBe(222000);
  });
});
