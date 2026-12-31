import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, RotateCcw } from 'lucide-react';
import { catalogApi } from '../services/api';
import type { Category, PageResponse, Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/SkeletonCard';
import { EmptyState } from '../components/EmptyState';
import { Pagination } from '../components/Pagination';

const PRICE_PRESETS = [
  { label: 'Under ₹500', min: '', max: '500' },
  { label: '₹500 – ₹2,000', min: '500', max: '2000' },
  { label: '₹2,000 – ₹10,000', min: '2000', max: '10000' },
  { label: '₹10,000 – ₹50,000', min: '10000', max: '50000' },
  { label: 'Above ₹50,000', min: '50000', max: '' },
];

export const ProductsPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [brandFilter, setBrandFilter] = useState('');
  const [data, setData] = useState<PageResponse<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileFilters, setMobileFilters] = useState(false);

  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const brand = params.get('brand') || '';
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';
  const minRating = params.get('minRating') || '';
  const minDiscount = params.get('minDiscount') || '';
  const flashDeal = params.get('flashDeal') === 'true';
  const inStock = params.get('inStock') === 'true';
  const sortBy = params.get('sortBy') || 'popular';
  const page = Number(params.get('page') || 0);

  useEffect(() => {
    catalogApi.categories().then(setCategories).catch(() => {});
    catalogApi.brands().then(setBrands).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    catalogApi
      .products({
        q: q || undefined,
        category: category || undefined,
        brand: brand || undefined,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        minRating: minRating ? Number(minRating) : undefined,
        minDiscount: minDiscount ? Number(minDiscount) : undefined,
        flashDeal: flashDeal ? true : undefined,
        inStock: inStock ? true : undefined,
        sortBy,
        page,
        size: 16,
      })
      .then(setData)
      .finally(() => setLoading(false));
  }, [q, category, brand, minPrice, maxPrice, minRating, minDiscount, flashDeal, inStock, sortBy, page]);

  const updateParam = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    });
    if (!('page' in updates)) next.set('page', '0');
    setParams(next);
  };

  const resetAll = () => setParams(new URLSearchParams());

  const activeCategoryName = categories.find((c) => c.slug === category)?.name;
  const visibleBrands = brands.filter((b) => b.toLowerCase().includes(brandFilter.toLowerCase())).slice(0, 14);
  const hasActiveFilters = Boolean(q || category || brand || minPrice || maxPrice || minRating || minDiscount || flashDeal || inStock);

  const FiltersPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-brand-600" /> Filters
        </h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
          >
            <RotateCcw className="h-3 w-3" /> Clear All
          </button>
        )}
      </div>

      {/* Categories */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Categories</h3>
        <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => updateParam({ category: null })}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
              !category ? 'bg-brand-50 text-brand-700 font-bold dark:bg-brand-950/50 dark:text-blue-300' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => updateParam({ category: c.slug })}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                category === c.slug
                  ? 'bg-brand-50 text-brand-700 font-bold dark:bg-brand-950/50 dark:text-blue-300'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <span className="truncate">{c.name}</span>
              <span className="text-[10px] text-slate-400 tabular-nums">{c.productCount}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Presets */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Price Range</h3>
        <div className="space-y-1">
          {PRICE_PRESETS.map((pr) => {
            const active = minPrice === pr.min && maxPrice === pr.max;
            return (
              <button
                key={pr.label}
                type="button"
                onClick={() => updateParam({ minPrice: active ? null : pr.min, maxPrice: active ? null : pr.max })}
                className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                  active ? 'bg-brand-50 text-brand-700 font-bold dark:bg-brand-950/50 dark:text-blue-300' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {pr.label}
              </button>
            );
          })}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <input
            type="number"
            placeholder="Min ₹"
            value={minPrice}
            onChange={(e) => updateParam({ minPrice: e.target.value })}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs tabular-nums"
          />
          <input
            type="number"
            placeholder="Max ₹"
            value={maxPrice}
            onChange={(e) => updateParam({ maxPrice: e.target.value })}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs tabular-nums"
          />
        </div>
      </div>

      {/* Rating */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Customer Rating</h3>
        <div className="space-y-1.5">
          {['4.5', '4', '3.5'].map((r) => (
            <label key={r} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="radio"
                name="rating"
                checked={minRating === r}
                onChange={() => updateParam({ minRating: r })}
                className="accent-brand-600"
              />
              <span>{r}★ &amp; above</span>
            </label>
          ))}
        </div>
      </div>

      {/* Discount */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Discount</h3>
        <div className="space-y-1.5">
          {['10', '20', '35'].map((d) => (
            <label key={d} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="radio"
                name="discount"
                checked={minDiscount === d}
                onChange={() => updateParam({ minDiscount: d })}
                className="accent-brand-600"
              />
              <span>{d}% off or more</span>
            </label>
          ))}
        </div>
      </div>

      {/* Brands */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Brand</h3>
        <input
          type="text"
          value={brandFilter}
          onChange={(e) => setBrandFilter(e.target.value)}
          placeholder="Search brands..."
          className="mb-2 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs"
        />
        <div className="space-y-1 max-h-44 overflow-y-auto">
          {visibleBrands.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => updateParam({ brand: brand === b ? null : b })}
              className={`block w-full truncate rounded-lg px-2 py-1 text-left text-xs transition ${
                brand === b ? 'bg-brand-50 text-brand-700 font-bold dark:bg-brand-950/50 dark:text-blue-300' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      {/* Toggles */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2">
        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => updateParam({ inStock: e.target.checked ? 'true' : null })}
            className="rounded accent-brand-600"
          />
          In Stock Only
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={flashDeal}
            onChange={(e) => updateParam({ flashDeal: e.target.checked ? 'true' : null })}
            className="rounded accent-saffron-500"
          />
          Flash Deals Only
        </label>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-6">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="sticky top-[168px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-soft max-h-[calc(100vh-190px)] overflow-y-auto">
            {FiltersPanel}
          </div>
        </aside>

        {/* Main listing */}
        <div className="flex-1 min-w-0">
          {/* Header bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-soft mb-5">
            <div>
              <h1 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                {flashDeal ? 'Flash Deals' : activeCategoryName || (q ? `Search: "${q}"` : 'All Products')}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                {data ? `${data.totalElements.toLocaleString('en-IN')} products found` : 'Loading catalog...'}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileFilters(true)}
                className="lg:hidden inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
              </button>
              <label htmlFor="sort-select" className="text-xs font-semibold text-slate-500 hidden sm:inline">Sort:</label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => updateParam({ sortBy: e.target.value })}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:border-brand-500 focus:outline-none"
              >
                <option value="popular">Popularity</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="discount">Biggest Discount</option>
                <option value="newest">Newest First</option>
              </select>
            </div>
          </div>

          {/* Active filter chips */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {q && <Chip label={`Search: ${q}`} onRemove={() => updateParam({ q: null })} />}
              {category && <Chip label={activeCategoryName || category} onRemove={() => updateParam({ category: null })} />}
              {brand && <Chip label={`Brand: ${brand}`} onRemove={() => updateParam({ brand: null })} />}
              {(minPrice || maxPrice) && <Chip label={`₹${minPrice || '0'} – ₹${maxPrice || 'Any'}`} onRemove={() => updateParam({ minPrice: null, maxPrice: null })} />}
              {minRating && <Chip label={`${minRating}★+`} onRemove={() => updateParam({ minRating: null })} />}
              {minDiscount && <Chip label={`${minDiscount}%+ off`} onRemove={() => updateParam({ minDiscount: null })} />}
              {flashDeal && <Chip label="Flash Deals" onRemove={() => updateParam({ flashDeal: null })} />}
              {inStock && <Chip label="In Stock" onRemove={() => updateParam({ inStock: null })} />}
            </div>
          )}

          {loading ? (
            <ProductGridSkeleton count={12} />
          ) : !data || data.content.length === 0 ? (
            <EmptyState
              title="No matching products found"
              description="Try adjusting your search query, price range, or category filters to explore our full catalog of 180+ items."
              actionLabel="Reset All Filters"
              onAction={resetAll}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {data.content.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => updateParam({ page: String(p) })} />
            </>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFilters && (
        <div className="fixed inset-0 z-[80] flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileFilters(false)} />
          <div className="relative z-10 w-80 max-w-[85vw] bg-white dark:bg-slate-900 p-5 overflow-y-auto h-full shadow-elevated">
            <button type="button" onClick={() => setMobileFilters(false)} className="absolute right-4 top-4 p-1 text-slate-500">
              <X className="h-5 w-5" />
            </button>
            {FiltersPanel}
          </div>
        </div>
      )}
    </div>
  );
};

const Chip: React.FC<{ label: string; onRemove: () => void }> = ({ label, onRemove }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 dark:bg-brand-950/50 px-3 py-1 text-xs font-semibold text-brand-700 dark:text-blue-300 ring-1 ring-brand-200 dark:ring-brand-800">
    {label}
    <button type="button" onClick={onRemove} aria-label={`Remove filter ${label}`} className="hover:text-rose-600">
      <X className="h-3 w-3" />
    </button>
  </span>
);
