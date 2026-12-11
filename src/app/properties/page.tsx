'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Synchronized Search Results with List & Interactive Map View
// ==============================================================================

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Property, SearchFilterState, TransactionType, PropertyCategory } from '@/types';
import { PropertyCard } from '@/components/property/PropertyCard';
import { PropertyMap } from '@/components/property/PropertyMap';
import { FilterSidebar } from '@/components/property/FilterSidebar';
import {
  List,
  Map as MapIcon,
  Columns,
  SlidersHorizontal,
  ChevronDown,
  Building2,
  X,
  Search,
} from 'lucide-react';

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // View mode: 'split' | 'list' | 'map'
  const [viewMode, setViewMode] = useState<'split' | 'list' | 'map'>('split');
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [highlightedPropertyId, setHighlightedPropertyId] = useState<string | null>(null);

  // Search filter state from URL
  const [filters, setFilters] = useState<SearchFilterState>({
    query: searchParams.get('query') || undefined,
    city: searchParams.get('city') || undefined,
    transaction_type: (searchParams.get('type') as TransactionType) || undefined,
    category: (searchParams.get('category') as PropertyCategory) || undefined,
    min_price: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
    max_price: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
    is_verified_only: searchParams.get('verified') === 'true',
    sort_by: (searchParams.get('sort') as any) || 'newest',
    page: 1,
  });

  const [properties, setProperties] = useState<Property[]>([]);
  const [totalResults, setTotalResults] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch properties from server API
  const fetchProperties = async (currentFilters: SearchFilterState) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (currentFilters.query) params.set('query', currentFilters.query);
      if (currentFilters.city && currentFilters.city !== 'all') params.set('city', currentFilters.city);
      if (currentFilters.transaction_type && currentFilters.transaction_type !== 'all')
        params.set('type', currentFilters.transaction_type);
      if (currentFilters.category && currentFilters.category !== 'all')
        params.set('category', currentFilters.category);
      if (currentFilters.min_price) params.set('minPrice', currentFilters.min_price.toString());
      if (currentFilters.max_price) params.set('maxPrice', currentFilters.max_price.toString());
      if (currentFilters.bedrooms && currentFilters.bedrooms.length > 0)
        params.set('bedrooms', currentFilters.bedrooms.join(','));
      if (currentFilters.furnishing && currentFilters.furnishing.length > 0)
        params.set('furnishing', currentFilters.furnishing.join(','));
      if (currentFilters.seller_type && currentFilters.seller_type.length > 0)
        params.set('sellerType', currentFilters.seller_type.join(','));
      if (currentFilters.is_verified_only) params.set('verified', 'true');
      if (currentFilters.sort_by) params.set('sort', currentFilters.sort_by);
      if (currentFilters.bounds) {
        params.set('north', currentFilters.bounds.north.toString());
        params.set('south', currentFilters.bounds.south.toString());
        params.set('east', currentFilters.bounds.east.toString());
        params.set('west', currentFilters.bounds.west.toString());
      }

      const res = await fetch(`/api/properties?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setProperties(data.data);
        setTotalResults(data.total);
      }
    } catch (err) {
      console.error('Failed to fetch properties:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties(filters);
  }, [
    filters.query,
    filters.city,
    filters.transaction_type,
    filters.category,
    filters.min_price,
    filters.max_price,
    filters.bedrooms,
    filters.furnishing,
    filters.seller_type,
    filters.is_verified_only,
    filters.sort_by,
  ]);

  const handleFilterChange = (newFilters: SearchFilterState) => {
    setFilters(newFilters);
    // Sync to URL parameters for shareable search
    const params = new URLSearchParams();
    if (newFilters.query) params.set('query', newFilters.query);
    if (newFilters.city) params.set('city', newFilters.city);
    if (newFilters.transaction_type && newFilters.transaction_type !== 'all')
      params.set('type', newFilters.transaction_type);
    if (newFilters.category && newFilters.category !== 'all')
      params.set('category', newFilters.category);
    if (newFilters.min_price) params.set('minPrice', newFilters.min_price.toString());
    if (newFilters.max_price) params.set('maxPrice', newFilters.max_price.toString());
    if (newFilters.is_verified_only) params.set('verified', 'true');
    router.replace(`/properties?${params.toString()}`, { scroll: false });
  };

  const handleResetFilters = () => {
    const emptyFilters: SearchFilterState = {
      query: undefined,
      city: undefined,
      transaction_type: undefined,
      category: undefined,
      min_price: undefined,
      max_price: undefined,
      bedrooms: undefined,
      furnishing: undefined,
      seller_type: undefined,
      is_verified_only: false,
      sort_by: 'newest',
      page: 1,
    };
    setFilters(emptyFilters);
    router.replace('/properties', { scroll: false });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* 1. TOP CONTROLS & VIEW TOGGLE BAR */}
      <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        {/* Left: Summary Count & Search Input */}
        <div className="flex items-center gap-3 flex-1 min-w-[260px]">
          <div className="text-stone-800">
            <h1 className="text-lg font-black tracking-tight leading-none">
              {filters.city ? `${filters.city} Real Estate` : 'All India Properties'}
            </h1>
            <p className="text-xs text-stone-500 mt-1 font-medium">
              Showing <strong>{totalResults}</strong> verified results
            </p>
          </div>

          <div className="relative flex-1 max-w-sm hidden sm:block">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.query || ''}
              onChange={(e) =>
                setFilters({ ...filters, query: e.target.value ? e.target.value : undefined })
              }
              placeholder="Search locality, landmark, PIN..."
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-stone-200 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-brand-700"
            />
          </div>
        </div>

        {/* Right: Sort & View Toggle Buttons */}
        <div className="flex items-center gap-2">
          {/* Mobile Filter Toggle */}
          <button
            onClick={() => setIsFilterDrawerOpen(!isFilterDrawerOpen)}
            className="lg:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 bg-stone-50 hover:bg-stone-100"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-brand-700" />
            <span>Filters</span>
          </button>

          {/* Sort Dropdown */}
          <select
            value={filters.sort_by || 'newest'}
            onChange={(e) => handleFilterChange({ ...filters, sort_by: e.target.value as any })}
            className="text-xs font-semibold bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5 text-stone-700 focus:outline-none"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          {/* Synchronized View Switcher */}
          <div className="flex bg-stone-100 p-1 rounded-xl border border-stone-200">
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition ${
                viewMode === 'list'
                  ? 'bg-brand-800 text-white shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
              title="List View Only"
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">List</span>
            </button>

            <button
              onClick={() => setViewMode('split')}
              className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition ${
                viewMode === 'split'
                  ? 'bg-brand-800 text-white shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
              title="Split View (List + Interactive Map)"
            >
              <Columns className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Split</span>
            </button>

            <button
              onClick={() => setViewMode('map')}
              className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition ${
                viewMode === 'map'
                  ? 'bg-brand-800 text-white shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
              title="Full Interactive Map View"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Map</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. MAIN LAYOUT: SIDEBAR + RESULTS + MAP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Filter Sidebar (Desktop) */}
        <div className="hidden lg:block lg:col-span-3 sticky top-24">
          <FilterSidebar
            filters={filters}
            onChange={handleFilterChange}
            onReset={handleResetFilters}
          />
        </div>

        {/* Mobile Filter Modal */}
        {isFilterDrawerOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm lg:hidden flex justify-end">
            <div className="w-80 bg-white h-full overflow-y-auto p-4 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b">
                <span className="font-bold text-sm">Filters</span>
                <button
                  onClick={() => setIsFilterDrawerOpen(false)}
                  className="p-1 rounded-md text-stone-500 hover:bg-stone-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <FilterSidebar
                filters={filters}
                onChange={(f) => {
                  handleFilterChange(f);
                  setIsFilterDrawerOpen(false);
                }}
                onReset={handleResetFilters}
              />
            </div>
          </div>
        )}

        {/* Dynamic Center/Right: Split, List, or Map View */}
        <div
          className={`${
            viewMode === 'list'
              ? 'lg:col-span-9'
              : viewMode === 'map'
              ? 'lg:col-span-9'
              : 'lg:col-span-9'
          }`}
        >
          {viewMode === 'split' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              {/* Left Column: Property Cards */}
              <div className="xl:col-span-6 space-y-4 max-h-[calc(100vh-170px)] overflow-y-auto pr-1">
                {isLoading ? (
                  <div className="p-8 text-center text-xs text-stone-500 font-semibold">
                    Searching verified database...
                  </div>
                ) : properties.length === 0 ? (
                  <div className="p-12 text-center bg-white rounded-2xl border border-stone-200 space-y-3">
                    <Building2 className="w-12 h-12 text-stone-400 mx-auto" />
                    <h3 className="font-bold text-stone-800 text-sm">No properties match your criteria</h3>
                    <p className="text-xs text-stone-500 max-w-xs mx-auto">
                      Try widening your budget, clearing specific filters, or searching another Indian locality.
                    </p>
                    <button
                      onClick={handleResetFilters}
                      className="px-4 py-2 bg-brand-800 text-white rounded-xl text-xs font-bold"
                    >
                      Reset All Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-4">
                    {properties.map((property) => (
                      <PropertyCard
                        key={property.id}
                        property={property}
                        isHighlighted={property.id === highlightedPropertyId}
                        onHover={(id) => setHighlightedPropertyId(id)}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Sticky Interactive Map */}
              <div className="xl:col-span-6 sticky top-24 h-[calc(100vh-170px)] min-h-[460px]">
                <PropertyMap
                  properties={properties}
                  highlightedPropertyId={highlightedPropertyId}
                  onSelectProperty={(prop) => setHighlightedPropertyId(prop.id)}
                  onBoundsChange={(bounds) => {
                    // Update bounds without triggering full page reset
                    setFilters((prev) => ({ ...prev, bounds }));
                  }}
                />
              </div>
            </div>
          )}

          {viewMode === 'list' && (
            <div className="space-y-4">
              {isLoading ? (
                <div className="p-8 text-center text-xs text-stone-500 font-semibold">
                  Searching database...
                </div>
              ) : properties.length === 0 ? (
                <div className="p-12 text-center bg-white rounded-2xl border border-stone-200">
                  <p className="text-xs text-stone-500">No properties found. Try resetting filters.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {properties.map((property) => (
                    <PropertyCard
                      key={property.id}
                      property={property}
                      isHighlighted={property.id === highlightedPropertyId}
                      onHover={(id) => setHighlightedPropertyId(id)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {viewMode === 'map' && (
            <div className="h-[calc(100vh-170px)] min-h-[550px]">
              <PropertyMap
                properties={properties}
                highlightedPropertyId={highlightedPropertyId}
                onSelectProperty={(prop) => setHighlightedPropertyId(prop.id)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PropertiesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-stone-500">Loading marketplace...</div>}>
      <SearchResultsContent />
    </Suspense>
  );
}
