'use client';

import { ArrowRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ProductCard } from '@/components/storefront/ProductCard';
import { storefrontApi } from '@/lib/api/client';
import { GENDER_LABELS } from '@/lib/format';
import type {
  PaginatedResponse,
  ProductGender,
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

interface ShopShowcase {
  featured: PublicProduct[];
  bags: PublicProduct[];
  watches: PublicProduct[];
}

interface ShopCatalogClientProps {
  initialData: PaginatedResponse<PublicProduct>;
  categories: PublicCategory[];
  collections: PublicCollection[];
  initialFilters: ShopFilters;
  showcase?: ShopShowcase;
}

interface ShowcaseRailProps {
  title: string;
  eyebrow: string;
  items: PublicProduct[];
  onSeeAll: () => void;
}

function ShowcaseRail({ title, eyebrow, items, onSeeAll }: ShowcaseRailProps) {
  if (items.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h2 className="font-serif text-xl sm:text-2xl text-[var(--ink)]">
            {title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onSeeAll}
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--gold)] hover:underline cursor-pointer shrink-0"
        >
          <span>Voir tout</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="-mx-5 px-5 md:mx-0 md:px-0 flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
        {items.map((product) => (
          <div
            key={product.id}
            className="flex w-[44vw] min-w-[160px] max-w-[235px] sm:w-[220px] md:w-[240px] shrink-0 snap-start"
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function ShopCatalogClient({
  initialData,
  categories,
  collections,
  initialFilters,
  showcase,
}: ShopCatalogClientProps) {
  const router = useRouter();
  const [filters, setFilters] = useState<ShopFilters>(initialFilters);
  const [searchInput, setSearchInput] = useState(initialFilters.search);
  const [data, setData] = useState<PaginatedResponse<PublicProduct>>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filtersDrawerOpen, setFiltersDrawerOpen] = useState(false);
  const isFirstRender = useRef(true);

  const syncUrlAndFetch = async (next: ShopFilters, scrollToTop = false) => {
    const sp = new URLSearchParams();
    if (next.search) sp.set('search', next.search);
    if (next.category) sp.set('category', next.category);
    if (next.collection) sp.set('collection', next.collection);
    if (next.type) sp.set('type', next.type);
    if (next.gender) sp.set('gender', next.gender);
    if (next.estDisponible) sp.set('estDisponible', next.estDisponible);
    if (next.sort && next.sort !== 'featured') sp.set('sort', next.sort);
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
      if (scrollToTop && typeof window !== 'undefined') {
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      }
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

  useEffect(() => {
    if (!filtersDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFiltersDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filtersDrawerOpen]);

  const updateFilter = (patch: Partial<ShopFilters>) => {
    const next: ShopFilters = {
      ...filters,
      ...patch,
      page: patch.page ?? 1,
    };
    setFilters(next);
    const isPageChange = patch.page !== undefined;
    if (isPageChange && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    void syncUrlAndFetch(next, isPageChange);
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
      sort: 'featured',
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
      (filters.sort && filters.sort !== 'featured'),
  );

  const secondaryFilterCount = [
    filters.collection,
    filters.gender,
    filters.estDisponible,
    filters.sort && filters.sort !== 'featured' ? filters.sort : '',
  ].filter(Boolean).length;

  const isDiscoveryView = Boolean(
    showcase && !hasActiveFilter && filters.page === 1,
  );

  return (
    <div className="container-x py-4 sm:py-9 pb-28 md:pb-14 space-y-5 sm:space-y-7">
      {/* Compact Header */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <span className="eyebrow">Catalogue Officiel</span>
          <h1 className="display text-3xl sm:text-5xl mt-0.5">
            La Boutique Malado
          </h1>
        </div>
        {hasActiveFilter && (
          <span className="text-xs text-[var(--ink-muted)] shrink-0">
            {data.meta.total} résultat{data.meta.total > 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Single-Row Compact Search + Filter Trigger */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search
            className="h-4 w-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Rechercher une création..."
            aria-label="Rechercher une création"
            className="input !pl-10"
          />
        </div>

        <button
          type="button"
          onClick={() => setFiltersDrawerOpen(true)}
          aria-label="Ouvrir les filtres et le tri"
          className="btn-ghost !px-3.5 sm:!px-4 shrink-0 text-xs"
        >
          <SlidersHorizontal className="h-4 w-4 text-[var(--gold)]" aria-hidden="true" />
          <span className="hidden sm:inline">Filtres &amp; Tri</span>
          {secondaryFilterCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--gold)] px-1.5 text-[10px] font-bold text-[var(--gold-ink)]">
              {secondaryFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Category Pills Rail */}
      <div
        role="navigation"
        aria-label="Catégories de la boutique"
        className="flex md:flex-wrap overflow-x-auto no-scrollbar gap-2 -mx-5 px-5 md:mx-0 md:px-0 pb-0.5"
      >
        <button
          type="button"
          data-active={!filters.category && !filters.type}
          onClick={() => updateFilter({ category: '', type: '' })}
          className="chip shrink-0 min-h-[38px]"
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
                type: '',
              })
            }
            className="chip shrink-0 min-h-[38px]"
          >
            {cat.nom}
          </button>
        ))}
      </div>

      {/* Active filter summary chips (when filtered) */}
      {hasActiveFilter && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {filters.type && (
            <button
              type="button"
              onClick={() => updateFilter({ type: '' })}
              className="chip"
              data-active="true"
            >
              <span>Type : {filters.type}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
          {filters.collection && (
            <button
              type="button"
              onClick={() => updateFilter({ collection: '' })}
              className="chip"
              data-active="true"
            >
              <span>
                Collection :{' '}
                {collections.find((c) => c.slug === filters.collection)?.nom ??
                  filters.collection}
              </span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
          {filters.gender && (
            <button
              type="button"
              onClick={() => updateFilter({ gender: '' })}
              className="chip"
              data-active="true"
            >
              <span>
                {GENDER_LABELS[filters.gender as ProductGender] ?? filters.gender}
              </span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
          {filters.estDisponible === 'true' && (
            <button
              type="button"
              onClick={() => updateFilter({ estDisponible: '' })}
              className="chip"
              data-active="true"
            >
              <span>En stock uniquement</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs text-[var(--gold)] hover:underline cursor-pointer ml-1"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tout effacer</span>
          </button>
        </div>
      )}

      {/* Discovery Horizontal Rails (Unfiltered Page 1 Only) */}
      {isDiscoveryView && showcase && (
        <div className="space-y-8 pt-1">
          <ShowcaseRail
            eyebrow="Sélection de la Maison"
            title="En vedette"
            items={showcase.featured}
            onSeeAll={() => updateFilter({ estDisponible: 'true', sort: 'featured' })}
          />
          <ShowcaseRail
            eyebrow="Maroquinerie"
            title="Sacs & Cabas"
            items={showcase.bags}
            onSeeAll={() => updateFilter({ type: 'SAC' })}
          />
          <ShowcaseRail
            eyebrow="Horlogerie"
            title="Montres Signature"
            items={showcase.watches}
            onSeeAll={() => updateFilter({ type: 'MONTRE' })}
          />
        </div>
      )}

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="card p-6 border-[var(--terracotta)]/40 text-sm text-[var(--terracotta)]"
        >
          {error}
        </div>
      )}

      {/* Main Mixed / Filtered Grid */}
      <section className="space-y-4">
        {isDiscoveryView && (
          <div className="pt-2 border-t border-[var(--border)]">
            <span className="eyebrow">Explorer le Catalogue</span>
            <h2 className="font-serif text-xl sm:text-2xl text-[var(--ink)]">
              Toute la Maison
            </h2>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="card h-72 sm:h-96 animate-pulse bg-[var(--surface)]"
              />
            ))}
          </div>
        ) : data.items.length === 0 ? (
          <div className="card p-12 text-center space-y-4">
            <h2 className="font-serif text-2xl">Aucune création trouvée</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Modifiez vos critères ou réinitialisez les filtres pour parcourir
              toute la boutique.
            </p>
            <button type="button" onClick={resetFilters} className="btn-primary">
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {data.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Pagination */}
      {data.meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            type="button"
            disabled={filters.page <= 1 || loading}
            onClick={() => updateFilter({ page: filters.page - 1 })}
            className="btn-ghost !py-2 !px-4 text-xs"
          >
            Précédent
          </button>

          <span className="text-xs text-[var(--ink-muted)] px-2 tabular-nums">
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

      {/* Filter & Sort Bottom Sheet / Modal */}
      {filtersDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="boutique-filters-title"
          onClick={() => setFiltersDrawerOpen(false)}
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/65 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-lg rounded-t-3xl md:rounded-3xl border border-[var(--border)] bg-[var(--bg)] p-6 space-y-5 max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-3">
              <h2
                id="boutique-filters-title"
                className="font-serif text-2xl text-[var(--ink)]"
              >
                Filtres &amp; Tri
              </h2>
              <button
                type="button"
                onClick={() => setFiltersDrawerOpen(false)}
                aria-label="Fermer les filtres"
                className="h-9 w-9 rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="boutique-sort"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  Trier par
                </label>
                <select
                  id="boutique-sort"
                  value={filters.sort}
                  onChange={(e) => updateFilter({ sort: e.target.value })}
                  className="input"
                >
                  <option value="featured">Sélection Malado (recommandé)</option>
                  <option value="newest">Nouveautés</option>
                  <option value="price_asc">Prix croissant</option>
                  <option value="price_desc">Prix décroissant</option>
                  <option value="name_asc">Nom A–Z</option>
                </select>
              </div>

              {collections.length > 0 && (
                <div>
                  <span className="block text-xs text-[var(--ink-muted)] mb-2">
                    Collections
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      data-active={!filters.collection}
                      onClick={() => updateFilter({ collection: '' })}
                      className="chip"
                    >
                      Toutes
                    </button>
                    {collections.map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        data-active={filters.collection === col.slug}
                        onClick={() =>
                          updateFilter({
                            collection:
                              filters.collection === col.slug ? '' : col.slug,
                          })
                        }
                        className="chip"
                      >
                        {col.nom}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <span className="block text-xs text-[var(--ink-muted)] mb-2">
                  Genre
                </span>
                <div className="flex flex-wrap gap-2">
                  {(['FEMME', 'HOMME', 'MIXTE'] as ProductGender[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      data-active={filters.gender === g}
                      onClick={() =>
                        updateFilter({
                          gender: filters.gender === g ? '' : g,
                        })
                      }
                      className="chip"
                    >
                      {GENDER_LABELS[g]}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-3 min-h-[44px] text-sm text-[var(--ink)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={filters.estDisponible === 'true'}
                  onChange={(e) =>
                    updateFilter({
                      estDisponible: e.target.checked ? 'true' : '',
                    })
                  }
                  className="h-4 w-4 accent-[var(--gold)]"
                />
                <span>Afficher uniquement les pièces en stock</span>
              </label>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => {
                  resetFilters();
                  setFiltersDrawerOpen(false);
                }}
                className="btn-ghost text-xs"
              >
                Réinitialiser
              </button>
              <button
                type="button"
                onClick={() => setFiltersDrawerOpen(false)}
                className="btn-primary text-xs"
              >
                Voir les créations ({data.meta.total})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
