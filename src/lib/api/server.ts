import { getServerApiBaseUrl } from '@/lib/env';
import type {
  CustomerReview,
  PaginatedResponse,
  ProductReviewsResponse,
  PublicCategory,
  PublicCoffret,
  PublicCollection,
  PublicProduct,
  PublicStoreSettings,
  SenegalRegion,
  ShippingZone,
} from '@/types/storefront';

export const DEFAULT_STORE_SETTINGS: PublicStoreSettings = {
  storeName: 'MALADO',
  tagline: 'Montres & accessoires au design africain',
  whatsappPhone: '221770806555',
  supportEmail: 'contact@malado.fr',
  pickupEnabled: true,
  deliveryEnabled: true,
  pickupAddress: 'Amitié – Résidence Lavande Sablux, Dakar',
  pickupHours: 'Lun–Sam · 10h–19h',
  currency: 'FCFA',
  loyaltyEnabled: true,
  loyaltyPointsPerAmount: 1,
  loyaltyAmountStep: 1000,
  loyaltyPointValueFcfa: 10,
  loyaltySilverMin: 100,
  loyaltyGoldMin: 500,
  loyaltyPlatinumMin: 1500,
  coffretEssentielSupplement: 0,
  coffretPremiumSupplement: 5000,
  coffretPrestigeSupplement: 12000,
  coffretTwoItemsDiscount: 10,
  coffretThreePlusDiscount: 15,
  enabledPaymentMethods: ['WAVE', 'ORANGE_MONEY', 'YAS', 'CARD', 'COD'],
  reviewsEnabled: true,
};

async function fetchJsonSafe<T>(path: string, fallback: T): Promise<T> {
  const base = getServerApiBaseUrl();
  try {
    const res = await fetch(`${base}${path}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
      headers: {
        Accept: 'application/json',
      },
    });
    if (!res.ok) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}

export function fetchPublicSettingsServer(): Promise<PublicStoreSettings> {
  return fetchJsonSafe<PublicStoreSettings>(
    '/settings/public',
    DEFAULT_STORE_SETTINGS,
  );
}

export function fetchCategoriesServer(): Promise<PublicCategory[]> {
  return fetchJsonSafe<PublicCategory[]>('/categories', []);
}

export function fetchCollectionsServer(): Promise<PublicCollection[]> {
  return fetchJsonSafe<PublicCollection[]>('/collections', []);
}

export interface ServerProductQuery {
  search?: string;
  category?: string;
  collection?: string;
  type?: string;
  gender?: string;
  estDisponible?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
  page?: number | string;
  limit?: number | string;
}

export function fetchProductsServer(
  query: ServerProductQuery = {},
): Promise<PaginatedResponse<PublicProduct>> {
  const sp = new URLSearchParams();
  Object.entries(query).forEach(([key, val]) => {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      sp.set(key, String(val));
    }
  });
  const qs = sp.toString();
  return fetchJsonSafe<PaginatedResponse<PublicProduct>>(
    `/products${qs ? `?${qs}` : ''}`,
    {
      items: [],
      meta: { page: 1, limit: 24, total: 0, totalPages: 1 },
    },
  );
}

export function fetchProductBySlugServer(
  slugOrId: string,
): Promise<PublicProduct | null> {
  return fetchJsonSafe<PublicProduct | null>(
    `/products/${encodeURIComponent(slugOrId)}`,
    null,
  );
}

export function fetchCoffretsServer(): Promise<PublicCoffret[]> {
  return fetchJsonSafe<PublicCoffret[]>('/coffrets', []);
}

export function fetchFeaturedReviewsServer(
  limit = 6,
): Promise<CustomerReview[]> {
  return fetchJsonSafe<CustomerReview[]>(
    `/reviews/featured?limit=${limit}`,
    [],
  );
}

export function fetchProductReviewsServer(
  productId: string,
  page = 1,
  limit = 10,
): Promise<ProductReviewsResponse> {
  return fetchJsonSafe<ProductReviewsResponse>(
    `/reviews/product/${encodeURIComponent(productId)}?page=${page}&limit=${limit}`,
    {
      items: [],
      summary: {
        averageRating: 0,
        totalCount: 0,
        distribution: { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 },
      },
      meta: { page: 1, limit, total: 0, totalPages: 1 },
    },
  );
}

export function fetchLocationsTreeServer(): Promise<SenegalRegion[]> {
  return fetchJsonSafe<SenegalRegion[]>('/locations/tree', []);
}

export function fetchShippingZonesServer(): Promise<ShippingZone[]> {
  return fetchJsonSafe<ShippingZone[]>('/shipping/zones', []);
}
