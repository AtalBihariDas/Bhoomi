'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Search Filter Drawer & Sidebar Component
// ==============================================================================

import React from 'react';
import { SearchFilterState, TransactionType, PropertyCategory, FurnishingStatus, SellerType } from '@/types';
import { TOP_INDIAN_CITIES } from '@/lib/data/indianCities';
import { Filter, RotateCcw, Check, ShieldCheck } from 'lucide-react';

interface FilterSidebarProps {
  filters: SearchFilterState;
  onChange: (newFilters: SearchFilterState) => void;
  onReset: () => void;
}

export function FilterSidebar({ filters, onChange, onReset }: FilterSidebarProps) {
  const transactionTypes: { label: string; value: TransactionType | 'all' }[] = [
    { label: 'All', value: 'all' },
    { label: 'Buy', value: 'buy' },
    { label: 'Rent', value: 'rent' },
    { label: 'Lease', value: 'lease' },
  ];

  const categories: { label: string; value: PropertyCategory | 'all' }[] = [
    { label: 'All Types', value: 'all' },
    { label: 'Apartments', value: 'apartment' },
    { label: 'Villas', value: 'villa' },
    { label: 'Plots / Land', value: 'plot_land' },
    { label: 'Commercial Office', value: 'commercial_office' },
    { label: 'Penthouse', value: 'penthouse' },
  ];

  const bhkOptions = [1, 2, 3, 4];

  const furnishingOptions: { label: string; value: FurnishingStatus }[] = [
    { label: 'Fully Furnished', value: 'fully_furnished' },
    { label: 'Semi-Furnished', value: 'semi_furnished' },
    { label: 'Unfurnished', value: 'unfurnished' },
  ];

  const sellerOptions: { label: string; value: SellerType }[] = [
    { label: 'Owner', value: 'owner' },
    { label: 'Agent', value: 'agent' },
    { label: 'Builder', value: 'builder' },
  ];

  const toggleBhk = (bhk: number) => {
    const current = filters.bedrooms || [];
    const exists = current.includes(bhk);
    const updated = exists ? current.filter((b) => b !== bhk) : [...current, bhk];
    onChange({ ...filters, bedrooms: updated, page: 1 });
  };

  const toggleFurnishing = (val: FurnishingStatus) => {
    const current = filters.furnishing || [];
    const exists = current.includes(val);
    const updated = exists ? current.filter((f) => f !== val) : [...current, val];
    onChange({ ...filters, furnishing: updated, page: 1 });
  };

  const toggleSellerType = (val: SellerType) => {
    const current = filters.seller_type || [];
    const exists = current.includes(val);
    const updated = exists ? current.filter((s) => s !== val) : [...current, val];
    onChange({ ...filters, seller_type: updated, page: 1 });
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-6 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-100">
        <div className="flex items-center gap-2 font-bold text-sm text-stone-800">
          <Filter className="w-4 h-4 text-brand-700" />
          <span>Filters</span>
        </div>
        <button
          onClick={onReset}
          className="text-xs text-stone-500 hover:text-brand-800 flex items-center gap-1 font-semibold transition"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      {/* 1. Transaction Type */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
          Purpose
        </label>
        <div className="grid grid-cols-4 gap-1 p-1 bg-stone-100 rounded-xl">
          {transactionTypes.map((t) => (
            <button
              key={t.value}
              onClick={() => onChange({ ...filters, transaction_type: t.value, page: 1 })}
              className={`py-1.5 text-xs font-bold rounded-lg transition capitalize ${
                (filters.transaction_type || 'all') === t.value
                  ? 'bg-brand-800 text-white shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. City Selector */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
          City
        </label>
        <select
          value={filters.city || 'all'}
          onChange={(e) => onChange({ ...filters, city: e.target.value === 'all' ? undefined : e.target.value, page: 1 })}
          className="w-full text-xs font-medium bg-stone-50 border border-stone-200 rounded-xl px-3 py-2.5 text-stone-800 focus:outline-none focus:ring-2 focus:ring-brand-700"
        >
          <option value="all">All India (Nationwide)</option>
          {TOP_INDIAN_CITIES.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name} ({c.state})
            </option>
          ))}
        </select>
      </div>

      {/* 3. Property Category */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
          Property Type
        </label>
        <div className="space-y-1">
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => onChange({ ...filters, category: cat.value, page: 1 })}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition flex items-center justify-between ${
                (filters.category || 'all') === cat.value
                  ? 'bg-brand-50 text-brand-800 font-bold'
                  : 'text-stone-600 hover:bg-stone-50'
              }`}
            >
              <span>{cat.label}</span>
              {(filters.category || 'all') === cat.value && (
                <Check className="w-3.5 h-3.5 text-brand-700" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Bedrooms (BHK) */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
          Bedrooms (BHK)
        </label>
        <div className="grid grid-cols-4 gap-1.5">
          {bhkOptions.map((bhk) => {
            const isSelected = filters.bedrooms?.includes(bhk);
            return (
              <button
                key={bhk}
                onClick={() => toggleBhk(bhk)}
                className={`py-2 rounded-xl text-xs font-bold border transition ${
                  isSelected
                    ? 'bg-brand-800 text-white border-brand-800 shadow-sm'
                    : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300'
                }`}
              >
                {bhk} {bhk === 4 ? '4+ BHK' : 'BHK'}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Budget Presets (INR Lakhs & Crores) */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
          Max Budget
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { label: '₹50 L', val: 5000000 },
            { label: '₹1 Cr', val: 10000000 },
            { label: '₹2 Cr', val: 20000000 },
            { label: '₹5 Cr', val: 50000000 },
            { label: '₹10 Cr', val: 100000000 },
            { label: 'Any', val: undefined },
          ].map((preset) => {
            const isSelected = filters.max_price === preset.val;
            return (
              <button
                key={preset.label}
                onClick={() => onChange({ ...filters, max_price: preset.val, page: 1 })}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition ${
                  isSelected
                    ? 'bg-brand-800 text-white border-brand-800'
                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-stone-300'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 6. Verified Listings Only Toggle */}
      <div className="pt-2 border-t border-stone-100">
        <label className="flex items-center justify-between cursor-pointer p-2 rounded-xl bg-emerald-50/60 border border-emerald-100">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span className="text-xs font-bold text-emerald-900">Verified Only</span>
          </div>
          <input
            type="checkbox"
            checked={filters.is_verified_only || false}
            onChange={(e) => onChange({ ...filters, is_verified_only: e.target.checked, page: 1 })}
            className="w-4 h-4 accent-emerald-700 rounded cursor-pointer"
          />
        </label>
      </div>

      {/* 7. Furnishing Status */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
          Furnishing
        </label>
        <div className="space-y-1.5">
          {furnishingOptions.map((f) => {
            const isSelected = filters.furnishing?.includes(f.value);
            return (
              <label
                key={f.value}
                className="flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={isSelected || false}
                  onChange={() => toggleFurnishing(f.value)}
                  className="rounded border-stone-300 accent-brand-800"
                />
                <span>{f.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* 8. Listed By (Seller Type) */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
          Listed By
        </label>
        <div className="space-y-1.5">
          {sellerOptions.map((s) => {
            const isSelected = filters.seller_type?.includes(s.value);
            return (
              <label
                key={s.value}
                className="flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={isSelected || false}
                  onChange={() => toggleSellerType(s.value)}
                  className="rounded border-stone-300 accent-brand-800"
                />
                <span>{s.label}</span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
