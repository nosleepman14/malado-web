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
    sort: readParam(sp.sort, 'newest'),
    page: Math.max(1, Number(readParam(sp.page, '1')) || 1),
  };

  const [initialData, categories, collections] = await Promise.all([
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
  ]);

  return (
    <ShopCatalogClient
      initialData={initialData}
      categories={categories}
      collections={collections}
      initialFilters={filters}
    />
  );
}
