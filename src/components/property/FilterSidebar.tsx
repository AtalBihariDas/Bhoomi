'use client';

import { Button, Input, Select } from '@/components/ui/primitives';
import { SearchFilterState, FurnishingStatus, SellerType } from '@/types';
import { TOP_INDIAN_CITIES } from '@/lib/data/indianCities';
import { Filter, GraduationCap, RotateCcw } from 'lucide-react';

interface FilterSidebarProps {
  filters: SearchFilterState;
  onChange: (newFilters: SearchFilterState) => void;
  onReset: () => void;
}

const AMENITY_FILTERS = [
  'Parking',
  'Wi-Fi',
  'Food Availability',
  'Attached Bathroom',
  'Roommate Availability',
  'Lift',
  'Power Backup',
  '24x7 Security',
];

const COLLEGE_ANCHORS = [
  { id: 'iit_bombay', label: 'IIT Bombay (Mumbai)', lat: 19.1334, lng: 72.9133 },
  { id: 'du_north', label: 'Delhi University North Campus', lat: 28.688, lng: 77.209 },
  { id: 'iisc_blr', label: 'IISc / Christ (Bengaluru)', lat: 13.0219, lng: 77.5671 },
  { id: 'iit_madras', label: 'IIT Madras (Chennai)', lat: 12.9915, lng: 80.2337 },
  { id: 'iiit_hyd', label: 'IIIT / HCU (Hyderabad)', lat: 17.445, lng: 78.3498 },
  { id: 'sppu_pune', label: 'Savitribai Phule Pune Univ.', lat: 18.5529, lng: 73.8256 },
];

export function FilterSidebar({ filters, onChange, onReset }: FilterSidebarProps) {
  const bhkOptions = [1, 2, 3, 4];
  const bathOptions = [1, 2, 3, 4];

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

  const toggleNumber = (key: 'bedrooms' | 'bathrooms', num: number) => {
    const current = filters[key] || [];
    const updated = current.includes(num) ? current.filter((n) => n !== num) : [...current, num];
    onChange({ ...filters, [key]: updated, page: 1 });
  };

  const toggleFurnishing = (val: FurnishingStatus) => {
    const current = filters.furnishing || [];
    const updated = current.includes(val) ? current.filter((f) => f !== val) : [...current, val];
    onChange({ ...filters, furnishing: updated, page: 1 });
  };

  const toggleSeller = (val: SellerType) => {
    const current = filters.seller_type || [];
    const updated = current.includes(val) ? current.filter((s) => s !== val) : [...current, val];
    onChange({ ...filters, seller_type: updated, page: 1 });
  };

  const toggleAmenity = (item: string) => {
    const current = filters.amenities || [];
    const updated = current.includes(item) ? current.filter((a) => a !== item) : [...current, item];
    onChange({ ...filters, amenities: updated, page: 1 });
  };

  const selectedCampus =
    COLLEGE_ANCHORS.find((c) => c.lat === filters.college_lat && c.lng === filters.college_lng)?.id ?? '';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--heading)]">
          <Filter size={16} className="text-[var(--action)]" aria-hidden="true" />
          <span>More Filters</span>
        </div>
        <Button type="button" variant="quiet" onClick={onReset} className="!min-h-9 !px-2 text-xs">
          <RotateCcw size={14} aria-hidden="true" /> Clear all
        </Button>
      </div>

      {/* City quick select */}
      <Select
        label="City"
        value={filters.city ?? ''}
        onChange={(e) => onChange({ ...filters, city: e.target.value || undefined, page: 1 })}
      >
        <option value="">All India</option>
        {TOP_INDIAN_CITIES.map((c) => (
          <option key={c.id} value={c.name}>
            {c.name}
          </option>
        ))}
      </Select>

      {/* Area range */}
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Min area (sq.ft)"
          type="number"
          min={0}
          placeholder="e.g. 500"
          value={filters.min_area ?? ''}
          onChange={(e) =>
            onChange({ ...filters, min_area: e.target.value ? Number(e.target.value) : undefined, page: 1 })
          }
        />
        <Input
          label="Max area (sq.ft)"
          type="number"
          min={0}
          placeholder="e.g. 3000"
          value={filters.max_area ?? ''}
          onChange={(e) =>
            onChange({ ...filters, max_area: e.target.value ? Number(e.target.value) : undefined, page: 1 })
          }
        />
      </div>

      {/* Bedrooms */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-[var(--heading)]">Bedrooms (BHK)</span>
        <div className="flex flex-wrap gap-2">
          {bhkOptions.map((n) => {
            const active = filters.bedrooms?.includes(n);
            return (
              <button
                key={n}
                type="button"
                onClick={() => toggleNumber('bedrooms', n)}
                className={`min-h-9 rounded-xl border px-3 text-xs font-semibold ${
                  active
                    ? 'border-[var(--action)] bg-[var(--sage)] text-[var(--action)]'
                    : 'border-[var(--border)] bg-white text-[var(--body)]'
                }`}
              >
                {n} BHK
              </button>
            );
          })}
        </div>
      </div>

      {/* Bathrooms */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-[var(--heading)]">Bathrooms</span>
        <div className="flex flex-wrap gap-2">
          {bathOptions.map((n) => {
            const active = filters.bathrooms?.includes(n);
            return (
              <button
                key={n}
                type="button"
                onClick={() => toggleNumber('bathrooms', n)}
                className={`min-h-9 rounded-xl border px-3 text-xs font-semibold ${
                  active
                    ? 'border-[var(--action)] bg-[var(--sage)] text-[var(--action)]'
                    : 'border-[var(--border)] bg-white text-[var(--body)]'
                }`}
              >
                {n}+ Bath
              </button>
            );
          })}
        </div>
      </div>

      {/* Furnishing */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-[var(--heading)]">Furnishing</span>
        <div className="flex flex-wrap gap-2">
          {furnishingOptions.map((opt) => {
            const active = filters.furnishing?.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggleFurnishing(opt.value)}
                className={`min-h-9 rounded-xl border px-3 text-xs font-semibold ${
                  active
                    ? 'border-[var(--action)] bg-[var(--sage)] text-[var(--action)]'
                    : 'border-[var(--border)] bg-white text-[var(--body)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Amenities & Student Facilities */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-[var(--heading)]">
          Amenities & Student Facilities
        </span>
        <div className="flex flex-wrap gap-2">
          {AMENITY_FILTERS.map((item) => {
            const active = filters.amenities?.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleAmenity(item)}
                className={`min-h-9 rounded-full border px-3 text-xs font-semibold ${
                  active
                    ? 'border-[var(--action)] bg-[var(--sage)] text-[var(--action)]'
                    : 'border-[var(--border)] bg-white text-[var(--body)]'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      {/* Seller Type */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-[var(--heading)]">Listed By</span>
        <div className="flex flex-wrap gap-2">
          {sellerOptions.map((opt) => {
            const active = filters.seller_type?.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggleSeller(opt.value)}
                className={`min-h-9 rounded-xl border px-3 text-xs font-semibold ${
                  active
                    ? 'border-[var(--action)] bg-[var(--sage)] text-[var(--action)]'
                    : 'border-[var(--border)] bg-white text-[var(--body)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Toggles: Owner-only, Negotiable, Verified, Student */}
      <div className="space-y-2.5 border-t border-[var(--border)] pt-3 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={Boolean(filters.is_negotiable_only)}
            onChange={(e) => onChange({ ...filters, is_negotiable_only: e.target.checked, page: 1 })}
          />
          Negotiable price only
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={Boolean(filters.is_verified_only)}
            onChange={(e) => onChange({ ...filters, is_verified_only: e.target.checked, page: 1 })}
          />
          Verified listings only
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={Boolean(filters.is_student_only)}
            onChange={(e) => onChange({ ...filters, is_student_only: e.target.checked, page: 1 })}
          />
          Student accommodation / PG / Hostel
        </label>
      </div>

      {/* Student & College Distance */}
      <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--sage)] p-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--heading)]">
          <GraduationCap size={15} className="text-[var(--action)]" aria-hidden="true" />
          Student Discovery & College Proximity
        </div>
        <Input
          label="Max Security Deposit (₹)"
          type="number"
          min={0}
          placeholder="e.g. 25000"
          value={filters.max_deposit ?? ''}
          onChange={(e) =>
            onChange({ ...filters, max_deposit: e.target.value ? Number(e.target.value) : undefined, page: 1 })
          }
        />
        <Select
          label="Near College / Campus"
          value={selectedCampus}
          onChange={(e) => {
            const match = COLLEGE_ANCHORS.find((c) => c.id === e.target.value);
            onChange({
              ...filters,
              college_lat: match?.lat,
              college_lng: match?.lng,
              max_distance_km: match ? filters.max_distance_km ?? 5 : undefined,
              page: 1,
            });
          }}
        >
          <option value="">Any location</option>
          {COLLEGE_ANCHORS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Select>
        {filters.college_lat !== undefined && (
          <Select
            label="Max Straight-Line Distance (approx.)"
            value={String(filters.max_distance_km ?? 5)}
            onChange={(e) => onChange({ ...filters, max_distance_km: Number(e.target.value), page: 1 })}
          >
            <option value="2">Within 2 km (straight-line)</option>
            <option value="5">Within 5 km (straight-line)</option>
            <option value="10">Within 10 km (straight-line)</option>
            <option value="20">Within 20 km (straight-line)</option>
          </Select>
        )}
      </div>
    </div>
  );
}
