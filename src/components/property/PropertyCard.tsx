'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Property Card Component with Map Highlighting Integration
// ==============================================================================

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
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
  CheckCircle2,
  Heart,
  MessageCircle,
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
  const [isFavorited, setIsFavorited] = useState(false);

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

  const whatsappMessage = encodeURIComponent(
    `Hello, I am interested in your property on Bhoomi: "${property.title}" in ${property.location?.locality}, ${property.location?.city} priced at ${priceDisplay}. Please share more details.`
  );
  const whatsappUrl = property.lister?.phone
    ? `https://wa.me/${property.lister.phone.replace(/[^0-9]/g, '')}?text=${whatsappMessage}`
    : `https://wa.me/?text=${whatsappMessage}`;

  return (
    <div
      onMouseEnter={() => onHover && onHover(property.id)}
      onMouseLeave={() => onHover && onHover(null)}
      className={`group bg-white rounded-2xl overflow-hidden border transition-all duration-300 flex flex-col ${
        isHighlighted
          ? 'border-brand-700 shadow-xl ring-2 ring-brand-700/30 -translate-y-1'
          : 'border-stone-200 shadow-sm hover:shadow-lg hover:border-stone-300'
      }`}
    >
      {/* 1. Image Thumbnail & Badges */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-stone-100">
        <Image
          src={coverImage}
          alt={property.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 items-center z-10">
          <span className="bg-brand-900/90 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider backdrop-blur-sm">
            {property.transaction_type === 'buy' ? 'For Sale' : property.transaction_type === 'rent' ? 'For Rent' : 'Commercial Lease'}
          </span>

          {property.is_verified && (
            <span className="bg-emerald-600/95 text-white text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 backdrop-blur-sm shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified
            </span>
          )}

          {property.is_featured && (
            <span className="bg-amber-500 text-stone-950 text-[11px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
              Featured
            </span>
          )}
        </div>

        {/* Favorite Button */}
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsFavorited(!isFavorited);
          }}
          className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition z-10 ${
            isFavorited
              ? 'bg-rose-50 text-rose-600'
              : 'bg-black/30 hover:bg-black/50 text-white'
          }`}
          aria-label="Save property"
        >
          <Heart className={`w-4 h-4 ${isFavorited ? 'fill-rose-600' : ''}`} />
        </button>

        {/* Bottom Price on Image */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white z-10">
          <div>
            <div className="text-xl sm:text-2xl font-black tracking-tight text-white drop-shadow-md">
              {priceDisplay}
            </div>
            {pricePerSqFt && (
              <div className="text-[11px] text-stone-200 font-medium drop-shadow-sm">
                {pricePerSqFt}
              </div>
            )}
          </div>
          <span className="text-[11px] font-semibold bg-white/20 backdrop-blur-md text-white px-2 py-0.5 rounded-md capitalize">
            {property.seller_type}
          </span>
        </div>
      </div>

      {/* 2. Property Content */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Location */}
          <div className="flex items-center gap-1 text-xs text-stone-500 mb-1.5 font-medium">
            <MapPin className="w-3.5 h-3.5 text-brand-700 shrink-0" />
            <span className="truncate">
              {property.location?.locality}, {property.location?.city}
            </span>
          </div>

          {/* Title */}
          <Link href={`/properties/${property.id}`} className="block group-hover:text-brand-800 transition">
            <h3 className="font-bold text-stone-800 text-base leading-snug line-clamp-1 mb-3">
              {property.title}
            </h3>
          </Link>

          {/* Specs Grid */}
          <div className="grid grid-cols-3 gap-2 py-2.5 px-3 bg-stone-50 rounded-xl text-stone-700 text-xs border border-stone-100 mb-4">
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

            <div className="flex items-center gap-1.5 font-medium">
              <Bath className="w-4 h-4 text-brand-700 shrink-0" />
              <span>{property.attributes?.bathrooms || 1} Baths</span>
            </div>

            <div className="flex items-center gap-1.5 font-medium">
              <Maximize2 className="w-4 h-4 text-brand-700 shrink-0" />
              <span>{formatArea(property.attributes?.carpet_area || 0, property.attributes?.area_unit)}</span>
            </div>
          </div>
        </div>

        {/* 3. Footer Action Buttons */}
        <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-full bg-brand-100 text-brand-900 font-bold text-[10px] flex items-center justify-center">
              {property.lister?.full_name?.substring(0, 1) || 'O'}
            </div>
            <span className="text-xs text-stone-600 font-medium truncate max-w-[110px]">
              {property.lister?.full_name || 'Owner'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="p-2 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
              title="Chat on WhatsApp"
            >
              <MessageCircle className="w-4 h-4" />
            </a>

            <Link
              href={`/properties/${property.id}`}
              className="inline-flex items-center gap-1 bg-stone-900 hover:bg-brand-800 text-white text-xs font-bold px-3 py-2 rounded-lg transition"
            >
              <span>View Details</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
