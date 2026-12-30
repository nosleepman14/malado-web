import type { MetadataRoute } from 'next';
import { fetchProductsServer } from '@/lib/api/server';
import { getSiteUrl } from '@/lib/env';
import type { PublicProduct } from '@/types/storefront';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${siteUrl}/boutique`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${siteUrl}/coffret`, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${siteUrl}/atelier`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${siteUrl}/avis`, changeFrequency: 'weekly', priority: 0.7 },
  ];

  const allProducts: PublicProduct[] = [];
  const firstPage = await fetchProductsServer({ page: 1, limit: 100 });
  allProducts.push(...firstPage.items);

  const totalPages = Math.min(20, firstPage.meta?.totalPages ?? 1);
  if (totalPages > 1) {
    const restPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        fetchProductsServer({ page: i + 2, limit: 100 }),
      ),
    );
    for (const pageRes of restPages) {
      allProducts.push(...pageRes.items);
    }
  }

  const productRoutes: MetadataRoute.Sitemap = allProducts.map((p) => ({
    url: `${siteUrl}/produit/${p.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.75,
  }));

  return [...staticRoutes, ...productRoutes];
}
