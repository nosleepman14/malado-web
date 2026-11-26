export type ProductType =
  | 'MONTRE'
  | 'BRACELET_MONTRE'
  | 'SAC'
  | 'MAROQUINERIE'
  | 'LUNETTES'
  | 'CHAUSSURES'
  | 'BIJOU'
  | 'COFFRET'
  | 'CARTE'
  | 'CALENDRIER';

export type ProductGender = 'ELLE' | 'LUI' | 'MIXTE';
export type CoffretTier = 'ESSENTIEL' | 'PREMIUM' | 'PRESTIGE';
export type DeliveryMode = 'DELIVERY' | 'PICKUP';
export type PaymentMethod = 'WAVE' | 'ORANGE_MONEY' | 'YAS' | 'CARD' | 'COD';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
export type OrderStatus =
  | 'NOUVELLE'
  | 'CONFIRMEE'
  | 'LIVRAISON'
  | 'LIVREE'
  | 'ANNULEE';
export type LoyaltyTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';

export interface PublicStoreSettings {
  storeName: string;
  tagline: string;
  whatsappPhone: string;
  supportEmail: string;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  pickupAddress: string;
  pickupHours: string;
  currency: string;
  loyaltyEnabled: boolean;
  loyaltyPointsPerAmount: number;
  loyaltyAmountStep: number;
  loyaltyPointValueFcfa: number;
  loyaltySilverMin: number;
  loyaltyGoldMin: number;
  loyaltyPlatinumMin: number;
  coffretEssentielSupplement: number;
  coffretPremiumSupplement: number;
  coffretPrestigeSupplement: number;
  coffretTwoItemsDiscount: number;
  coffretThreePlusDiscount: number;
  enabledPaymentMethods: PaymentMethod[];
  reviewsEnabled: boolean;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductImage {
  id: string;
  url: string;
  altText?: string | null;
  position?: number;
}

export interface AppliedPromotion {
  id: string;
  nom: string;
  percent: number;
  scope: 'GLOBAL' | 'CATEGORY' | 'COLLECTION' | 'PRODUCT';
}

export interface PublicCategory {
  id: string;
  nom: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  position?: number;
  isActive?: boolean;
}

export interface PublicCollection {
  id: string;
  nom: string;
  slug: string;
  description?: string | null;
  accentColor?: string | null;
  imageUrl?: string | null;
  position?: number;
  isActive?: boolean;
}

export interface PublicProduct {
  id: string;
  nom: string;
  slug: string;
  sku?: string | null;
  description?: string | null;
  type: ProductType;
  gender: ProductGender;
  prix: number;
  regularPrice?: number | null;
  estDisponible: boolean;
  estCache?: boolean;
  specs?: ProductSpec[] | unknown;
  is3dEnabled?: boolean;
  model3dUrl?: string | null;
  categorieId: string;
  collectionId?: string | null;
  categorie?: {
    id: string;
    nom: string;
    slug: string;
  } | null;
  collection?: {
    id: string;
    nom: string;
    slug: string;
    accentColor?: string | null;
  } | null;
  images: ProductImage[];
  effectivePrice: number;
  compareAt: number | null;
  appliedPromotion: AppliedPromotion | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface PublicCoffretItem {
  quantite: number;
  position: number;
  id: string;
  nom: string;
  slug: string;
  prix: number;
  regularPrice?: number | null;
  categorieId: string;
  collectionId?: string | null;
  estDisponible: boolean;
  estCache?: boolean;
  images?: ProductImage[];
}

export interface PublicCoffret {
  id: string;
  nom: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  tier: CoffretTier;
  tierSupplement: number;
  pricingMode: 'AUTO_DISCOUNT' | 'FIXED_PRICE';
  discountPercent: number;
  fixedPrice?: number | null;
  estDisponible: boolean;
  isFeatured?: boolean;
  catalogueSubtotal: number;
  price: number;
  compareAt: number | null;
  savings: number;
  effectiveAvailability: boolean;
  items: PublicCoffretItem[];
}

export interface CoffretSimulationResult {
  tier: CoffretTier;
  discountPercent: number;
  catalogueSubtotal: number;
  tierSupplement: number;
  price: number;
  compareAt: number | null;
  savings: number;
}

export interface SenegalCity {
  id: string;
  name: string;
  departmentId: string;
  isActive: boolean;
}

export interface SenegalDepartment {
  id: string;
  code: string;
  name: string;
  regionId: string;
  isActive: boolean;
  cities: SenegalCity[];
}

export interface SenegalRegion {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  position: number;
  departments: SenegalDepartment[];
}

export interface ShippingZone {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  scope: 'LOCAL_SENEGAL' | 'INTERNATIONAL';
  fee: number;
  freeFrom?: number | null;
  delayLabel: string;
  allowCod: boolean;
  isActive: boolean;
  position: number;
  countries: string[];
}

export interface ShippingQuoteResult {
  deliveryMode: DeliveryMode;
  shippingZoneId: string | null;
  shippingZoneName: string | null;
  fee: number;
  baseFee: number;
  freeFrom: number | null;
  isFreeShipping: boolean;
  delayLabel: string;
  allowCod: boolean;
  pickupAddress?: string | null;
  resolvedLocation?: {
    country?: string;
    regionName?: string | null;
    departmentName?: string | null;
    cityName?: string | null;
  };
}

export interface PromoValidationResult {
  valid: true;
  code: string;
  type: 'PERCENT' | 'FIXED';
  value: number;
  partnerName?: string | null;
  discountAmount: number;
  finalAmount: number;
}

export interface CustomerReview {
  id: string;
  produitId: string;
  userId?: string | null;
  authorName: string;
  authorCity?: string | null;
  rating: number;
  title?: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  isFeatured: boolean;
  reply?: string | null;
  repliedAt?: string | null;
  createdAt: string;
  produit?: {
    id: string;
    nom: string;
    slug: string;
  };
}

export interface ReviewSummary {
  averageRating: number;
  totalCount: number;
  distribution: Record<'1' | '2' | '3' | '4' | '5', number>;
}

export interface ProductReviewsResponse {
  items: CustomerReview[];
  summary: ReviewSummary;
  meta: PaginationMeta;
}

export interface CustomerProfile {
  id: string;
  firstName: string | null;
  lastName: string | null;
  birthDate: string | null;
  gender: 'MALE' | 'FEMALE' | null;
  address: string | null;
  city: string | null;
  country: string | null;
  avatarUrl: string | null;
  language: 'FR' | 'EN';
  marketingOptIn: boolean;
  loyaltyPoints: number;
  loyaltyTier: LoyaltyTier;
}

export interface CustomerUser {
  id: string;
  email: string | null;
  phone: string | null;
  role: 'ADMIN' | 'AGENT' | 'CLIENT';
  isActive: boolean;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  profile: CustomerProfile | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export interface AuthResponse {
  user: CustomerUser;
  tokens: AuthTokens;
}

export interface OrderLineProduct {
  id: string;
  produitId: string;
  productName: string;
  quantite: number;
  unitPrice: number;
  customization?: {
    inscription?: string;
    wristSizeCm?: number;
    note?: string;
  } | null;
}

export interface OrderLineCoffret {
  id: string;
  coffretId: string;
  coffretName: string;
  quantite: number;
  unitPrice: number;
}

export interface OrderLineCustomCoffret {
  id: string;
  tier: CoffretTier;
  tierSupplement: number;
  discountPercent: number;
  giftMessage?: string | null;
  quantite: number;
  unitPrice: number;
}

export interface OrderPaymentTransaction {
  id: string;
  provider: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  externalRef?: string | null;
  checkoutUrl?: string | null;
  paidAt?: string | null;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  deliveryMode: DeliveryMode;
  shippingZoneName?: string | null;
  shippingFee: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  regionName?: string | null;
  departmentName?: string | null;
  cityName?: string | null;
  address?: string | null;
  country: string;
  recipientName?: string | null;
  recipientPhone?: string | null;
  giftMessage?: string | null;
  subtotalAmount: number;
  discountAmount: number;
  loyaltyDiscountAmount: number;
  loyaltyPointsRedeemed: number;
  loyaltyPointsEarned: number;
  totalAmount: number;
  promoCodeSnapshot?: string | null;
  notes?: string | null;
  createdAt: string;
  whatsappUrl?: string;
  produits?: OrderLineProduct[];
  coffrets?: OrderLineCoffret[];
  customCoffrets?: OrderLineCustomCoffret[];
  payments?: OrderPaymentTransaction[];
}

export interface PaymentInitiationResponse {
  id: string;
  commandeId: string;
  provider: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  checkoutUrl: string | null;
  externalRef: string | null;
}
