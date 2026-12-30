import { HomeSections } from '@/components/home/HomeSections';
import {
  fetchCategoriesServer,
  fetchCoffretsServer,
  fetchCollectionsServer,
  fetchFeaturedReviewsServer,
  fetchProductsServer,
  fetchPublicSettingsServer,
} from '@/lib/api/server';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [
    settings,
    categories,
    collections,
    productsRes,
    coffrets,
    featuredReviews,
  ] = await Promise.all([
    fetchPublicSettingsServer(),
    fetchCategoriesServer(),
    fetchCollectionsServer(),
    fetchProductsServer({ limit: 24, estDisponible: 'true', sort: 'newest' }),
    fetchCoffretsServer(),
    fetchFeaturedReviewsServer(6),
  ]);

  return (
    <HomeSections
      settings={settings}
      categories={categories}
      collections={collections}
      products={productsRes.items}
      totalProducts={productsRes.meta?.total ?? productsRes.items.length}
      coffrets={coffrets}
      featuredReviews={featuredReviews}
    />
  );
}
