import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CoffretTier } from '@/types/storefront';

export interface ProductCustomization {
  inscription?: string;
  wristSizeCm?: number;
  note?: string;
  font?: 'serif' | 'sans' | 'script';
  grain?: 'lisse' | 'graine' | 'croco';
  bodyColor?: string;
  flapColor?: string;
  hardware?: string;
  stitching?: string;
  monogramFinish?: 'gold' | 'silver' | 'blind';
  previewUrl?: string;
}

export interface CartProductItem {
  key: string;
  kind: 'product';
  produitId: string;
  nom: string;
  slug: string;
  unitPrice: number;
  compareAt: number | null;
  imageUrl: string;
  quantite: number;
  customization?: ProductCustomization;
}

export interface CartCoffretItem {
  key: string;
  kind: 'coffret';
  coffretId: string;
  nom: string;
  slug: string;
  tier: CoffretTier;
  unitPrice: number;
  compareAt: number | null;
  imageUrl: string;
  quantite: number;
}

export interface CustomCoffretComponent {
  produitId: string;
  nom: string;
  unitPrice: number;
  imageUrl: string;
  quantite: number;
}

export interface CartCustomCoffretItem {
  key: string;
  kind: 'custom-coffret';
  nom: string;
  tier: CoffretTier;
  items: CustomCoffretComponent[];
  unitPrice: number;
  compareAt: number | null;
  discountPercent: number;
  tierSupplement: number;
  giftMessage?: string;
  imageUrl: string;
  quantite: number;
}

export type CartItem =
  | CartProductItem
  | CartCoffretItem
  | CartCustomCoffretItem;

function clampQuantity(qty: number): number {
  if (!Number.isFinite(qty)) return 1;
  return Math.max(1, Math.min(20, Math.round(qty)));
}

function normalizeCustomization(
  raw?: ProductCustomization,
): ProductCustomization | undefined {
  if (!raw) return undefined;
  const inscription = raw.inscription?.trim() || undefined;
  const note = raw.note?.trim() || undefined;
  const wristSizeCm =
    typeof raw.wristSizeCm === 'number' && Number.isFinite(raw.wristSizeCm)
      ? raw.wristSizeCm
      : undefined;
  if (!inscription && !note && wristSizeCm === undefined) return undefined;
  return {
    ...(inscription ? { inscription } : {}),
    ...(wristSizeCm !== undefined ? { wristSizeCm } : {}),
    ...(note ? { note } : {}),
  };
}

export function buildProductCartKey(
  produitId: string,
  customization?: ProductCustomization,
): string {
  const clean = normalizeCustomization(customization);
  if (!clean) return `product:${produitId}`;
  return `product:${produitId}:${JSON.stringify(clean)}`;
}

export function buildCustomCoffretCartKey(params: {
  tier: CoffretTier;
  items: CustomCoffretComponent[];
  giftMessage?: string;
}): string {
  const sig = [...params.items]
    .sort((a, b) => a.produitId.localeCompare(b.produitId))
    .map((item) => `${item.produitId}x${item.quantite}`)
    .join(',');
  const msg = params.giftMessage?.trim() ?? '';
  return `custom-coffret:${params.tier}:${sig}:${msg}`;
}

function createSessionKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `malado-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

interface CartState {
  sessionKey: string;
  items: CartItem[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addProduct: (item: Omit<CartProductItem, 'key' | 'kind'>) => void;
  addCoffret: (item: Omit<CartCoffretItem, 'key' | 'kind'>) => void;
  addCustomCoffret: (
    item: Omit<CartCustomCoffretItem, 'key' | 'kind' | 'nom'>,
  ) => void;
  updateQuantity: (key: string, quantite: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      sessionKey: createSessionKey(),
      items: [],
      drawerOpen: false,
      setDrawerOpen: (drawerOpen) => set({ drawerOpen }),

      addProduct: (payload) => {
        const cleanCustom = normalizeCustomization(payload.customization);
        const key = buildProductCartKey(payload.produitId, cleanCustom);
        const existing = get().items.find((entry) => entry.key === key);
        const addedQty = clampQuantity(payload.quantite);

        if (existing) {
          set({
            items: get().items.map((entry) =>
              entry.key === key
                ? { ...entry, quantite: clampQuantity(entry.quantite + addedQty) }
                : entry,
            ),
            drawerOpen: true,
          });
          return;
        }

        const nextItem: CartProductItem = {
          key,
          kind: 'product',
          produitId: payload.produitId,
          nom: payload.nom,
          slug: payload.slug,
          unitPrice: payload.unitPrice,
          compareAt: payload.compareAt,
          imageUrl: payload.imageUrl,
          quantite: addedQty,
          ...(cleanCustom ? { customization: cleanCustom } : {}),
        };
        set({
          items: [...get().items, nextItem],
          drawerOpen: true,
        });
      },

      addCoffret: (payload) => {
        const key = `coffret:${payload.coffretId}`;
        const existing = get().items.find((entry) => entry.key === key);
        const addedQty = clampQuantity(payload.quantite);

        if (existing) {
          set({
            items: get().items.map((entry) =>
              entry.key === key
                ? { ...entry, quantite: clampQuantity(entry.quantite + addedQty) }
                : entry,
            ),
            drawerOpen: true,
          });
          return;
        }

        const nextItem: CartCoffretItem = {
          key,
          kind: 'coffret',
          coffretId: payload.coffretId,
          nom: payload.nom,
          slug: payload.slug,
          tier: payload.tier,
          unitPrice: payload.unitPrice,
          compareAt: payload.compareAt,
          imageUrl: payload.imageUrl,
          quantite: addedQty,
        };
        set({
          items: [...get().items, nextItem],
          drawerOpen: true,
        });
      },

      addCustomCoffret: (payload) => {
        const key = buildCustomCoffretCartKey({
          tier: payload.tier,
          items: payload.items,
          giftMessage: payload.giftMessage,
        });
        const existing = get().items.find((entry) => entry.key === key);
        const addedQty = clampQuantity(payload.quantite);

        if (existing) {
          set({
            items: get().items.map((entry) =>
              entry.key === key
                ? { ...entry, quantite: clampQuantity(entry.quantite + addedQty) }
                : entry,
            ),
            drawerOpen: true,
          });
          return;
        }

        const nextItem: CartCustomCoffretItem = {
          key,
          kind: 'custom-coffret',
          nom: `Coffret Sur Mesure ${payload.tier}`,
          tier: payload.tier,
          items: payload.items.map((c) => ({ ...c })),
          unitPrice: payload.unitPrice,
          compareAt: payload.compareAt,
          discountPercent: payload.discountPercent,
          tierSupplement: payload.tierSupplement,
          giftMessage: payload.giftMessage?.trim() || undefined,
          imageUrl: payload.imageUrl,
          quantite: addedQty,
        };
        set({
          items: [...get().items, nextItem],
          drawerOpen: true,
        });
      },

      updateQuantity: (key, quantite) => {
        const nextQty = Math.round(quantite);
        if (nextQty <= 0) {
          set({
            items: get().items.filter((entry) => entry.key !== key),
          });
          return;
        }
        const clamped = clampQuantity(nextQty);
        set({
          items: get().items.map((entry) =>
            entry.key === key ? { ...entry, quantite: clamped } : entry,
          ),
        });
      },

      removeItem: (key) => {
        set({
          items: get().items.filter((entry) => entry.key !== key),
        });
      },

      clearCart: () => set({ items: [] }),
    }),
    {
      name: 'malado-web-cart',
      partialize: (state) => ({
        items: state.items,
        sessionKey: state.sessionKey,
      }),
    },
  ),
);

export function selectCartCount(items: readonly CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantite, 0);
}

export function selectCartSubtotal(items: readonly CartItem[]): number {
  return items.reduce((sum, item) => sum + item.unitPrice * item.quantite, 0);
}
