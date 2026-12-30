import { getPublicApiBaseUrl } from '@/lib/env';
import type { CreateOrderRequestPayload } from '@/lib/checkout-helpers';
import { useCustomerAuthStore } from '@/stores/useCustomerAuthStore';
import type {
  AuthResponse,
  CoffretSimulationResult,
  CoffretTier,
  CustomerReview,
  CustomerUser,
  DeliveryMode,
  OrderRecord,
  PaginatedResponse,
  PaymentInitiationResponse,
  PaymentMethod,
  ProductReviewsResponse,
  PromoValidationResult,
  PublicCoffret,
  PublicProduct,
  SenegalRegion,
  ShippingQuoteResult,
  ShippingZone,
} from '@/types/storefront';

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

let refreshPromise: Promise<string | null> | null = null;

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;
  const maybeMsg = (payload as { message?: unknown }).message;
  if (typeof maybeMsg === 'string' && maybeMsg.trim()) return maybeMsg;
  if (Array.isArray(maybeMsg) && maybeMsg.length > 0) {
    return maybeMsg.map(String).join(' · ');
  }
  return fallback;
}

async function tryRefreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  const { refreshToken, updateTokens, clearSession } =
    useCustomerAuthStore.getState();

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${getPublicApiBaseUrl()}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) {
        clearSession();
        return null;
      }
      const data = (await res.json()) as AuthResponse;
      updateTokens(data.tokens);
      useCustomerAuthStore.getState().setUser(data.user);
      return data.tokens.accessToken;
    } catch {
      clearSession();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function rehydrateCustomerSession(): Promise<void> {
  if (typeof window === 'undefined') return;
  const { accessToken } = useCustomerAuthStore.getState();
  if (accessToken) return;
  await tryRefreshAccessToken();
}

async function requestJson<T>(
  path: string,
  options: RequestInit & { auth?: boolean; retryOn401?: boolean } = {},
): Promise<T> {
  const { auth = true, retryOn401 = true, headers, ...rest } = options;
  const base = getPublicApiBaseUrl();
  const token = auth ? useCustomerAuthStore.getState().accessToken : null;

  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has('Accept')) {
    mergedHeaders.set('Accept', 'application/json');
  }
  if (rest.body && !mergedHeaders.has('Content-Type')) {
    mergedHeaders.set('Content-Type', 'application/json');
  }
  if (token) {
    mergedHeaders.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${base}${path}`, {
    ...rest,
    credentials: 'include',
    headers: mergedHeaders,
    signal: rest.signal ?? AbortSignal.timeout(15_000),
  });

  if (res.status === 401 && auth && retryOn401) {
    const nextToken = await tryRefreshAccessToken();
    if (nextToken) {
      return requestJson<T>(path, {
        ...options,
        retryOn401: false,
      });
    }
  }

  const contentType = res.headers.get('content-type') ?? '';
  const body = contentType.includes('application/json')
    ? await res.json().catch(() => null)
    : null;

  if (!res.ok) {
    throw new ApiError(
      extractErrorMessage(body, `Erreur réseau (${res.status})`),
      res.status,
      body,
    );
  }

  return body as T;
}

export const storefrontApi = {
  listProducts: (params: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && String(v).trim() !== '') sp.set(k, String(v));
    });
    const qs = sp.toString();
    return requestJson<PaginatedResponse<PublicProduct>>(
      `/products${qs ? `?${qs}` : ''}`,
      { auth: false },
    );
  },

  joinWaitlist: (
    productId: string,
    payload: { phone?: string; email?: string },
  ) =>
    requestJson<{ joined: boolean; message?: string }>(
      `/products/${encodeURIComponent(productId)}/waitlist`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  listCoffrets: () =>
    requestJson<PublicCoffret[]>('/coffrets', { auth: false }),

  simulateCoffret: (payload: {
    tier?: CoffretTier;
    items: Array<{ produitId: string; quantite?: number }>;
  }) =>
    requestJson<CoffretSimulationResult>('/coffrets/simulate', {
      method: 'POST',
      auth: false,
      body: JSON.stringify(payload),
    }),

  validatePromoCode: (payload: {
    code: string;
    orderAmount: number;
  }) =>
    requestJson<PromoValidationResult>('/promo-codes/validate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getLocationsTree: () =>
    requestJson<SenegalRegion[]>('/locations/tree', { auth: false }),

  listShippingZones: () =>
    requestJson<ShippingZone[]>('/shipping/zones', { auth: false }),

  quoteShipping: (payload: {
    deliveryMode?: DeliveryMode;
    shippingZoneId?: string;
    regionId?: string;
    departmentId?: string;
    cityId?: string;
    country?: string;
    itemsSubtotal: number;
  }) =>
    requestJson<ShippingQuoteResult>('/shipping/quote', {
      method: 'POST',
      auth: false,
      body: JSON.stringify(payload),
    }),

  createOrder: (payload: CreateOrderRequestPayload) =>
    requestJson<OrderRecord>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  syncCart: (payload: {
    sessionKey: string;
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
    items: Array<{ nom: string; quantite: number; unitPrice: number }>;
    subtotalAmount: number;
  }) =>
    requestJson<{ synced: boolean }>('/cart/sync', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  markCartConverted: (sessionKey: string) =>
    requestJson<{ converted: boolean }>('/cart/converted', {
      method: 'POST',
      body: JSON.stringify({ sessionKey }),
    }),

  initiatePayment: (payload: { commandeId: string; method?: PaymentMethod }) =>
    requestJson<PaymentInitiationResponse>('/payments/initiate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMyOrders: (page = 1, limit = 20) =>
    requestJson<PaginatedResponse<OrderRecord>>(
      `/orders/my?page=${page}&limit=${limit}`,
    ),

  getOrderById: (id: string) =>
    requestJson<OrderRecord>(`/orders/${encodeURIComponent(id)}`),

  listProductReviews: (productId: string, page = 1, limit = 10) =>
    requestJson<ProductReviewsResponse>(
      `/reviews/product/${encodeURIComponent(productId)}?page=${page}&limit=${limit}`,
      { auth: false },
    ),

  createReview: (payload: {
    produitId?: string;
    commandeId?: string;
    authorName?: string;
    authorCity?: string;
    rating: number;
    title?: string;
    comment: string;
  }) =>
    requestJson<CustomerReview>('/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { identifier: string; password: string }) =>
    requestJson<AuthResponse>('/auth/login', {
      method: 'POST',
      auth: false,
      body: JSON.stringify(payload),
    }),

  register: (payload: {
    email?: string;
    phone?: string;
    password: string;
    firstName?: string;
    lastName?: string;
    country?: string;
    language?: 'FR' | 'EN';
  }) =>
    requestJson<AuthResponse>('/auth/register', {
      method: 'POST',
      auth: false,
      body: JSON.stringify(payload),
    }),

  requestOtp: (phone: string) =>
    requestJson<{ message: string }>('/auth/otp/request', {
      method: 'POST',
      auth: false,
      body: JSON.stringify({ phone }),
    }),

  verifyOtp: (phone: string, code: string) =>
    requestJson<AuthResponse>('/auth/otp/verify', {
      method: 'POST',
      auth: false,
      body: JSON.stringify({ phone, code }),
    }),

  logout: (refreshToken?: string | null) =>
    requestJson<{ message: string }>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify(refreshToken ? { refreshToken } : {}),
    }),

  forgotPassword: (identifier: string) =>
    requestJson<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      auth: false,
      body: JSON.stringify({ identifier }),
    }),

  resetPassword: (payload: {
    identifier: string;
    code: string;
    newPassword: string;
  }) =>
    requestJson<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      auth: false,
      body: JSON.stringify(payload),
    }),

  changePassword: (payload: {
    currentPassword?: string;
    otpCode?: string;
    newPassword: string;
  }) =>
    requestJson<{ message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => requestJson<CustomerUser>('/users/me'),

  updateMe: (payload: {
    firstName?: string;
    lastName?: string;
    address?: string;
    city?: string;
    country?: string;
    marketingOptIn?: boolean;
  }) =>
    requestJson<CustomerUser>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getGoogleAuthUrl: () => `${getPublicApiBaseUrl()}/auth/google`,
};
