import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductDetailClient } from '@/components/produit/ProductDetailClient';
import {
  fetchProductBySlugServer,
  fetchProductReviewsServer,
  fetchProductsServer,
  fetchPublicSettingsServer,
} from '@/lib/api/server';
import {
  formatFcfa,
  getProductImage,
  serializeJsonLd,
} from '@/lib/format';
import { getSiteUrl } from '@/lib/env';

export const dynamic = 'force-dynamic';

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    fetchProductBySlugServer(slug),
    fetchPublicSettingsServer(),
  ]);

  if (!product) {
    return {
      title: 'Création introuvable',
    };
  }

  const priceLabel = formatFcfa(product.effectivePrice, settings.currency);
  const imageUrl = getProductImage(product, 0);
  const absoluteImage = imageUrl.startsWith('http')
    ? imageUrl
    : `${getSiteUrl()}${imageUrl}`;

  return {
    title: `${product.nom} — ${priceLabel}`,
    description:
      product.description ||
      `${product.nom} par ${settings.storeName} à ${priceLabel}. Paiement Wave, Orange Money, Mixx by Yas & Carte.`,
    alternates: {
      canonical: `/produit/${product.slug}`,
    },
    openGraph: {
      type: 'website',
      title: `${product.nom} · ${priceLabel}`,
      description:
        product.description ||
        `Pièce authentique ${settings.storeName} — ${priceLabel}`,
      images: [{ url: absoluteImage, alt: product.nom }],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await fetchProductBySlugServer(slug);

  if (!product) {
    notFound();
  }

  const [reviews, similarRes] = await Promise.all([
    fetchProductReviewsServer(product.id, 1, 10),
    fetchProductsServer({
      category: product.categorie?.slug,
      limit: 5,
    }),
  ]);

  const similarProducts = similarRes.items
    .filter((entry) => entry.id !== product.id)
    .slice(0, 4);

  const siteUrl = getSiteUrl();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.nom,
    sku: product.sku ?? undefined,
    description: product.description ?? undefined,
    image: getProductImage(product, 0),
    offers: {
      '@type': 'Offer',
      url: `${siteUrl}/produit/${product.slug}`,
      priceCurrency: 'XOF',
      price: product.effectivePrice,
      availability: product.estDisponible
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
    ...(reviews.summary.totalCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: reviews.summary.averageRating,
            reviewCount: reviews.summary.totalCount,
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <ProductDetailClient
        product={product}
        similarProducts={similarProducts}
        initialReviews={reviews}
      />
    </>
  );
}
