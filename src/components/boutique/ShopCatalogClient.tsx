'use client';

import { Filter, Search, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ProductCard } from '@/components/storefront/ProductCard';
import { storefrontApi } from '@/lib/api/client';
import { GENDER_LABELS, PRODUCT_TYPE_LABELS } from '@/lib/format';
import type {
  PaginatedResponse,
  ProductGender,
  ProductType,
  PublicCategory,
  PublicCollection,
  PublicProduct,
} from '@/types/storefront';

interface ShopFilters {
  search: string;
  category: string;
  collection: string;
  type: string;
  gender: string;
  estDisponible: string;
  sort: string;
  page: number;
}

interface ShopCatalogClientProps {
  initialData: PaginatedResponse<PublicProduct>;
  categories: PublicCategory[];
  collections: PublicCollection[];
  initialFilters: ShopFilters;
}

export function ShopCatalogClient({
  initialData,
  categories,
  collections,
  initialFilters,
}: ShopCatalogClientProps) {
  const router = useRouter();
  const [filters, setFilters] = useState<ShopFilters>(initialFilters);
  const [searchInput, setSearchInput] = useState(initialFilters.search);
  const [data, setData] = useState<PaginatedResponse<PublicProduct>>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const isFirstRender = useRef(true);

  const syncUrlAndFetch = async (next: ShopFilters) => {
    const sp = new URLSearchParams();
    if (next.search) sp.set('search', next.search);
    if (next.category) sp.set('category', next.category);
    if (next.collection) sp.set('collection', next.collection);
    if (next.type) sp.set('type', next.type);
    if (next.gender) sp.set('gender', next.gender);
    if (next.estDisponible) sp.set('estDisponible', next.estDisponible);
    if (next.sort && next.sort !== 'newest') sp.set('sort', next.sort);
    if (next.page > 1) sp.set('page', String(next.page));
    const qs = sp.toString();
    router.replace(qs ? `/boutique?${qs}` : '/boutique', { scroll: false });

    setLoading(true);
    setError(null);
    try {
      const res = await storefrontApi.listProducts({
        search: next.search || undefined,
        category: next.category || undefined,
        collection: next.collection || undefined,
        type: next.type || undefined,
        gender: next.gender || undefined,
        estDisponible: next.estDisponible || undefined,
        sort: next.sort || undefined,
        page: next.page,
        limit: 12,
      });
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les créations.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      if (searchInput.trim() !== filters.search) {
        const next = { ...filters, search: searchInput.trim(), page: 1 };
        setFilters(next);
        void syncUrlAndFetch(next);
      }
    }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const updateFilter = (patch: Partial<ShopFilters>) => {
    const next: ShopFilters = {
      ...filters,
      ...patch,
      page: patch.page ?? 1,
    };
    setFilters(next);
    void syncUrlAndFetch(next);
    if (patch.page !== undefined && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const resetFilters = () => {
    setSearchInput('');
    const cleared: ShopFilters = {
      search: '',
      category: '',
      collection: '',
      type: '',
      gender: '',
      estDisponible: '',
      sort: 'newest',
      page: 1,
    };
    setFilters(cleared);
    void syncUrlAndFetch(cleared);
  };

  const hasActiveFilter = Boolean(
    filters.search ||
      filters.category ||
      filters.collection ||
      filters.type ||
      filters.gender ||
      filters.estDisponible ||
      filters.sort !== 'newest',
  );

  const advancedFilterCount = [
    filters.collection,
    filters.type,
    filters.gender,
    filters.estDisponible,
  ].filter(Boolean).length;

  return (
    <div className="container-x py-6 sm:py-12 pb-24 md:pb-14 space-y-5 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-4">
        <div>
          <span className="eyebrow">Catalogue Officiel</span>
          <h1 className="display text-3xl sm:text-5xl lg:text-6xl mt-1.5 sm:mt-2">
            La Boutique Malado
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-[var(--ink-muted)]">
          {data.meta.total} pièce{data.meta.total > 1 ? 's' : ''} trouvée
          {data.meta.total > 1 ? 's' : ''}
        </p>
      </div>

      {/* Category Horizontal Quick Rail (Mobile-First) */}
      {categories.length > 0 && (
        <div className="flex md:flex-wrap overflow-x-auto no-scrollbar gap-2 -mx-5 px-5 md:mx-0 md:px-0">
          <button
            type="button"
            data-active={filters.category === ''}
            onClick={() => updateFilter({ category: '' })}
            className="chip shrink-0"
          >
            Tout voir
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              data-active={filters.category === cat.slug}
              onClick={() =>
                updateFilter({
                  category: filters.category === cat.slug ? '' : cat.slug,
                })
              }
              className="chip shrink-0"
            >
              {cat.nom}
            </button>
          ))}
        </div>
      )}

      {/* Filters bar */}
      <div className="card p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 sm:gap-3.5 items-center">
          <div className="md:col-span-6 relative">
            <Search className="h-4 w-4 text-[var(--ink-soft)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Rechercher une montre, un sac, un modèle..."
              className="input !pl-10"
              aria-label="Rechercher dans la boutique"
            />
          </div>

          <div className="grid grid-cols-2 md:col-span-6 md:grid-cols-6 gap-2.5">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className="md:hidden btn-ghost !py-2 !px-3 text-xs w-full justify-center"
            >
              <Filter className="h-3.5 w-3.5 text-[var(--gold)]" />
              <span>
                Filtres{advancedFilterCount > 0 ? ` (${advancedFilterCount})` : ''}
              </span>
            </button>

            <div className="hidden md:block md:col-span-3">
              <select
                value={filters.type}
                onChange={(e) => updateFilter({ type: e.target.value })}
                className="input"
                aria-label="Filtrer par type"
              >
                <option value="">Tous types</option>
                {(Object.keys(PRODUCT_TYPE_LABELS) as ProductType[]).map((t) => (
                  <option key={t} value={t}>
                    {PRODUCT_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={filters.sort}
                onChange={(e) => updateFilter({ sort: e.target.value })}
                className="input"
                aria-label="Trier les résultats"
              >
                <option value="newest">Nouveautés</option>
                <option value="price_asc">Prix croissant</option>
                <option value="price_desc">Prix décroissant</option>
                <option value="name_asc">Nom A–Z</option>
              </select>
            </div>
          </div>
        </div>

        <div
          className={`${mobileFiltersOpen ? 'flex' : 'hidden md:flex'} flex-wrap items-center gap-2 pt-3 border-t border-[var(--border)]`}
        >
          <div className="w-full md:hidden mb-1">
            <select
              value={filters.type}
              onChange={(e) => updateFilter({ type: e.target.value })}
              className="input"
              aria-label="Filtrer par type mobile"
            >
              <option value="">Tous types de pièces</option>
              {(Object.keys(PRODUCT_TYPE_LABELS) as ProductType[]).map((t) => (
                <option key={t} value={t}>
                  {PRODUCT_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[var(--ink-soft)] mr-1">
            <Filter className="h-3.5 w-3.5" />
            Affiner :
          </span>

          <div className="w-full md:w-auto flex md:flex-wrap overflow-x-auto no-scrollbar gap-2 pb-1 md:pb-0">
            {collections.map((col) => (
              <button
                key={col.id}
                type="button"
                data-active={filters.collection === col.slug}
                onClick={() =>
                  updateFilter({
                    collection: filters.collection === col.slug ? '' : col.slug,
                  })
                }
                className="chip shrink-0"
              >
                {col.nom}
              </button>
            ))}
          </div>

          {(Object.keys(GENDER_LABELS) as ProductGender[]).map((g) => (
            <button
              key={g}
              type="button"
              data-active={filters.gender === g}
              onClick={() =>
                updateFilter({ gender: filters.gender === g ? '' : g })
              }
              className="chip"
            >
              {GENDER_LABELS[g]}
            </button>
          ))}

          <button
            type="button"
            data-active={filters.estDisponible === 'true'}
            onClick={() =>
              updateFilter({
                estDisponible: filters.estDisponible === 'true' ? '' : 'true',
              })
            }
            className="chip"
          >
            En stock uniquement
          </button>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="chip !text-[var(--terracotta)]"
            >
              <X className="h-3 w-3" />
              Réinitialiser
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[var(--terracotta)]/40 bg-[var(--terracotta)]/10 px-4 py-3 text-sm text-[var(--ink)]">
          {error}
        </div>
      )}

      {/* Results grid */}
      <div className={loading ? 'opacity-60 transition-opacity' : ''}>
        {data.items.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {data.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="card p-10 text-center space-y-3">
            <h2 className="font-serif text-3xl text-[var(--ink)]">
              Aucune pièce ne correspond à ces critères
            </h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Modifiez vos filtres ou réinitialisez la recherche pour parcourir
              toute la Maison.
            </p>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="btn-primary text-xs mt-2"
              >
                Voir toute la boutique
              </button>
            )}
          </div>
        )}
      </div>

      {/* Pagination */}
      {data.meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            type="button"
            disabled={filters.page <= 1 || loading}
            onClick={() => updateFilter({ page: filters.page - 1 })}
            className="btn-ghost !py-2 !px-4 text-xs"
          >
            Précédent
          </button>
          <span className="text-xs text-[var(--ink-muted)] px-3">
            Page {data.meta.page} sur {data.meta.totalPages}
          </span>
          <button
            type="button"
            disabled={filters.page >= data.meta.totalPages || loading}
            onClick={() => updateFilter({ page: filters.page + 1 })}
            className="btn-ghost !py-2 !px-4 text-xs"
          >
            Suivant
          </button>
        </div>
      )}
    </div>
  );
}
