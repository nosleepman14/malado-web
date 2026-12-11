import type { Metadata } from 'next';
import { ShopCatalogClient } from '@/components/boutique/ShopCatalogClient';
import {
  fetchCategoriesServer,
  fetchCollectionsServer,
  fetchProductsServer,
} from '@/lib/api/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Boutique — Garde-temps & Créations',
  description:
    'Parcourez les montres, bracelets, sacs et coffrets de la Maison Malado Dakar.',
  alternates: {
    canonical: '/boutique',
  },
};

interface BoutiquePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function readParam(
  raw: string | string[] | undefined,
  fallback = '',
): string {
  if (Array.isArray(raw)) return raw[0] ?? fallback;
  return raw ?? fallback;
}

export default async function BoutiquePage({ searchParams }: BoutiquePageProps) {
  const sp = await searchParams;
  const filters = {
    search: readParam(sp.search),
    category: readParam(sp.category),
    collection: readParam(sp.collection),
    type: readParam(sp.type),
    gender: readParam(sp.gender),
    estDisponible: readParam(sp.estDisponible),
    sort: readParam(sp.sort, 'featured'),
    page: Math.max(1, Number(readParam(sp.page, '1')) || 1),
  };

  const isDiscoveryMode =
    !filters.search &&
    !filters.category &&
    !filters.collection &&
    !filters.type &&
    !filters.gender &&
    !filters.estDisponible &&
    filters.sort === 'featured' &&
    filters.page === 1;

  const emptyRail = Promise.resolve({
    items: [],
    meta: { page: 1, limit: 8, total: 0, totalPages: 0 },
  });

  const [initialData, categories, collections, featuredRail, bagsRail, watchesRail] =
    await Promise.all([
      fetchProductsServer({
        search: filters.search,
        category: filters.category,
        collection: filters.collection,
        type: filters.type,
        gender: filters.gender,
        estDisponible: filters.estDisponible,
        sort: filters.sort,
        page: filters.page,
        limit: 12,
      }),
      fetchCategoriesServer(),
      fetchCollectionsServer(),
      isDiscoveryMode
        ? fetchProductsServer({ sort: 'featured', estDisponible: 'true', limit: 8 })
        : emptyRail,
      isDiscoveryMode
        ? fetchProductsServer({ type: 'SAC', estDisponible: 'true', limit: 8 })
        : emptyRail,
      isDiscoveryMode
        ? fetchProductsServer({ type: 'MONTRE', estDisponible: 'true', limit: 8 })
        : emptyRail,
    ]);

  return (
    <ShopCatalogClient
      initialData={initialData}
      categories={categories}
      collections={collections}
      initialFilters={filters}
      showcase={{
        featured: featuredRail.items,
        bags: bagsRail.items,
        watches: watchesRail.items,
      }}
    />
  );
}
