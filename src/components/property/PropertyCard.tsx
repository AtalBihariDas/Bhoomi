'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Property Card Component with Map Highlighting Integration
// ==============================================================================

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/lib/auth/context';
import { useCompare } from '@/lib/compare/context';
import { useRouter } from 'next/navigation';
import { Status } from '@/components/ui/primitives';
import { Property } from '@/types';
import {
  formatIndianPrice,
  formatPricePerSqFt,
  formatArea,
} from '@/lib/formatters';
import {
  Bed,
  Bath,
  Maximize2,
  MapPin,
  ShieldCheck,
  Heart,
  GitCompareArrows,
  ExternalLink,
} from 'lucide-react';

interface PropertyCardProps {
  property: Property;
  isHighlighted?: boolean;
  onHover?: (propertyId: string | null) => void;
  onClick?: (property: Property) => void;
}

export function PropertyCard({
  property,
  isHighlighted = false,
  onHover,
  onClick,
}: PropertyCardProps) {
  const { user, favoriteIds, toggleFavorite } = useAuth();
  const { isCompared, toggleCompare } = useCompare();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [favoriteError, setFavoriteError] = useState('');
  const isFavorited = favoriteIds.includes(property.id);
  const compared = isCompared(property.id);

  async function saveFavorite() {
    if (!user) {
      router.push('/auth/login?next=' + encodeURIComponent(location.pathname + location.search));
      return;
    }
    setSaving(true);
    setFavoriteError('');
    try {
      await toggleFavorite(property.id,!isFavorited);
    } catch (error) {
      setFavoriteError(error instanceof Error ? error.message : 'Could not save property.');
    } finally {
      setSaving(false);
    }
  }

  const coverImage =
    property.media?.find((m) => m.is_cover)?.url ||
    property.media?.[0]?.url ||
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80';

  const isRent = property.transaction_type === 'rent';
  const isLease = property.transaction_type === 'lease';
  const priceDisplay = formatIndianPrice(property.price, { perMonth: isRent || isLease });
  const pricePerSqFt = property.attributes?.carpet_area
    ? formatPricePerSqFt(property.price, property.attributes.carpet_area)
    : '';

  return (
    <div
      onMouseEnter={() => onHover && onHover(property.id)}
      onMouseLeave={() => onHover && onHover(null)}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('a,button')) return;
        if (onClick) onClick(property);
        else router.push(`/properties/${property.id}`);
      }}
      className={`ui-card group flex cursor-pointer flex-col overflow-hidden transition-shadow duration-300 ${
        isHighlighted
          ? 'border-brand-700 shadow-[var(--shadow)] ring-2 ring-brand-700/30 -translate-y-1'
          : 'border-stone-200 hover:shadow-[var(--shadow-raised)]'
      }`}
    >
      {/* 1. Image Thumbnail & Badges */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-stone-100">
        <Image
          src={coverImage}
          unoptimized={coverImage.startsWith('/api/property-images/')}
          alt={property.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover group-hover:scale-105 transition-transform duration-500"
        />

        <div className="absolute left-3 top-3 z-10">
          <Status>
            {property.status === 'sold'
              ? 'Sold'
              : property.status === 'rented'
                ? 'Rented'
                : property.transaction_type === 'buy'
                  ? 'For sale'
                  : property.transaction_type === 'rent'
                    ? 'For rent'
                    : property.transaction_type === 'pg'
                      ? 'PG / Student'
                      : 'For lease'}
          </Status>
        </div>

        {/* Favorite Button */}
        <button
          type="button"
          disabled={saving}
          onClick={(e) => {
            e.stopPropagation();
            void saveFavorite();
          }}
          className={`absolute top-3 right-3 grid min-h-11 min-w-11 place-items-center rounded-xl backdrop-blur-md transition z-10 ${
            isFavorited
              ? 'bg-rose-50 text-rose-600'
              : 'bg-white hover:bg-[var(--sage)] text-[var(--action)]'
          }`}
          aria-label="Save property"
          aria-pressed={isFavorited}
        >
          <Heart className={`w-4 h-4 ${isFavorited ? 'fill-rose-600' : ''}`} />
        </button>

      </div>

      {/* 2. Property Content */}
      <div className="flex flex-1 flex-col justify-between p-4">
        {favoriteError && <p role="alert" className="text-xs text-rose-800">{favoriteError}</p>}
        <div>
          <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <p className="text-xl font-semibold tracking-tight text-[var(--heading)]">{priceDisplay}</p>
            {pricePerSqFt && <span className="text-xs">{pricePerSqFt}</span>}
          </div>
          {/* Location */}
          <div className="flex items-center gap-1 text-xs text-stone-500 mb-1.5 font-medium">
            <MapPin className="w-3.5 h-3.5 text-brand-700 shrink-0" />
            {property.is_verified && <ShieldCheck size={15} className="shrink-0 text-[var(--action)]" aria-label="Verified listing" />}
            <span className="truncate">
              {property.location?.locality}, {property.location?.city}
            </span>
          </div>

          {/* Title */}
          <Link href={`/properties/${property.id}`} className="block group-hover:text-brand-800 transition">
            <h3 className="font-bold text-stone-800 text-base leading-snug line-clamp-2 mb-3">
              {property.title}
            </h3>
          </Link>

          {/* Specs Grid */}
          <div className="flex flex-wrap gap-x-3 gap-y-1 py-2 text-slate-700 text-xs border-y border-[var(--border)] mb-3">
            {property.attributes?.bedrooms !== undefined && property.attributes.bedrooms > 0 ? (
              <div className="flex items-center gap-1.5 font-medium">
                <Bed className="w-4 h-4 text-brand-700 shrink-0" />
                <span>{property.attributes.bedrooms} BHK</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 font-medium capitalize">
                <span>{property.property_category.replace('_', ' ')}</span>
              </div>
            )}

            {property.attributes?.bathrooms !== undefined && property.attributes.bathrooms > 0 && (
              <div className="flex items-center gap-1.5 font-medium">
                <Bath className="w-4 h-4 text-brand-700 shrink-0" />
                <span>{property.attributes.bathrooms} Baths</span>
              </div>
            )}

            <div className="flex items-center gap-1.5 font-medium">
              <Maximize2 className="w-4 h-4 text-brand-700 shrink-0" />
              <span>{formatArea(property.attributes?.carpet_area || 0, property.attributes?.area_unit)}</span>
            </div>
          </div>
        </div>

        {/* 3. Footer Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-full bg-brand-100 text-brand-900 font-bold text-[10px] flex items-center justify-center">
              {property.lister?.full_name?.substring(0, 1) || 'O'}
            </div>
            <span className="text-xs text-stone-600 font-medium truncate max-w-[110px]">
              {property.lister?.full_name || property.seller_type}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleCompare(property);
              }}
              aria-pressed={compared}
              aria-label={compared ? 'Remove from compare' : 'Add to compare'}
              className={`ui-button !min-h-9 !px-2.5 text-xs ${
                compared ? 'bg-[var(--sage)] text-[var(--action)]' : 'ui-button-secondary'
              }`}
            >
              <GitCompareArrows size={14} aria-hidden="true" />
              <span>{compared ? 'Added' : 'Compare'}</span>
            </button>

            <Link
              href={`/properties/${property.id}`}
              className="ui-button ui-button-primary !min-h-9 !px-3 text-xs"
            >
              <span>View</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
