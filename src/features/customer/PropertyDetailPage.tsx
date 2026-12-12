'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Property Detail Page Component
// ==============================================================================

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ApiRequestError, requestApi } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/context';
import { useCompare } from '@/lib/compare/context';
import { recordRecentlyViewed } from '@/lib/personalization/storage';
import { calculateEmi } from '@/features/calculators/financial';
import { AREA_CONVENTIONS, areaToolsHref, propertyAreaSqFt } from '@/features/calculators/area';
import { Property } from '@/types';
import { PropertyGallery } from '@/components/property/PropertyGallery';
import { PropertyInquiryModal } from '@/components/property/PropertyInquiryModal';
import { ReportModal } from '@/components/property/ReportModal';
import { PropertyCard } from '@/components/property/PropertyCard';
import { PropertyDetailMap } from '@/features/maps/PropertyDetailMap';
import {
  formatIndianPrice,
  formatListingPrice,
  listingRateSuffix,
  formatIndianNumber,
  formatPricePerSqFt,
  formatArea,
} from '@/lib/formatters';
import {
  Bed,
  Maximize2,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  Share2,
  Heart,
  GitCompareArrows,
  Lock,
  Check,
  ChevronRight,
} from 'lucide-react';

export default function PropertyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [favoriteError, setFavoriteError] = useState('');
  const { user, favoriteIds, pendingFavorites, toggleFavorite } = useAuth();
  const { isCompared, toggleCompare } = useCompare();
  const [result, setResult] = useState<{ key: string; property: Property | null; failed?: boolean }>();
  const [related, setRelated] = useState<{ key: string; properties: Property[] }>();
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${id}:${attempt}`;
  const property = result?.key === requestKey ? result.property : null;
  const similarListings = related?.key === requestKey ? related.properties : [];
  const [isInquiryModalOpen, setIsInquiryModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [shareNote, setShareNote] = useState('');

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function loadProperty() {
      try {
        const { data } = await requestApi<Property>(`/api/properties/${encodeURIComponent(id)}`, { signal });
        if (signal.aborted) return;
        setResult({ key: requestKey, property: data });
        if (!data) return;
        recordRecentlyViewed(data);
        const category = encodeURIComponent(data.property_category);
        void requestApi<Property[]>(`/api/properties?category=${category}&limit=4`, { signal })
          .then(({ data: matches }) => {
            if (!signal.aborted) setRelated({
              key: requestKey, properties: matches.filter(({ id }) => id !== data.id).slice(0, 3),
            });
          })
          .catch(() => {});
      } catch (error) {
        if (!signal.aborted) setResult({
          key: requestKey,
          property: null,
          failed: !(error instanceof ApiRequestError && error.status === 404),
        });
      }
    }

    void loadProperty();
    return () => controller.abort();
  }, [id, requestKey]);

  if (id && result?.key !== requestKey) {
    return <p role="status" className="page-shell py-16 text-center text-sm">Loading property details…</p>;
  }

  if (!property) {
    const failed = result?.key === requestKey && result.failed;
    return (
      <div className="page-shell py-12">
        <div className="ui-card mx-auto max-w-xl space-y-4 p-6">
          <h1 className="section-title">{failed ? 'Could not load this property' : 'Property listing not found'}</h1>
          <p role={failed ? 'alert' : undefined} className="text-sm">
            {failed ? 'Try loading the listing again.' : 'This listing may have been removed or may still be under review.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {failed && (
              <button type="button" className="ui-button ui-button-primary" onClick={() => setAttempt((current) => current + 1)}>
                Try again
              </button>
            )}
            <Link href="/properties" className="ui-button ui-button-secondary">Explore properties</Link>
          </div>
        </div>
      </div>
    );
  }

  const isRent = property.transaction_type === 'rent';
  const isLease = property.transaction_type === 'lease';
  const isPg = property.transaction_type === 'pg';
  const isRental = isRent || isLease || isPg;
  const priceDisplay = formatListingPrice(property);
  const squareFeet = propertyAreaSqFt(property.attributes);
  const pricePerSqFt = squareFeet && property.currency === 'INR' ? formatPricePerSqFt(property.price, squareFeet) : '';
  const monthlyMultiplier = property.rental_frequency && { day: 365 / 12, week: 52 / 12, month: 1, year: 1 / 12 }[property.rental_frequency];
  const totalMonthlyRental = isRental && monthlyMultiplier ? property.price * monthlyMultiplier + (property.maintenance_charge || 0) : null;
  const isFavorited = favoriteIds.includes(property.id);
  const compared = isCompared(property.id);
  const sampleEmi = !isRental
    ? calculateEmi({ principal: Math.round(property.price * 0.8), annualRatePercent: 8.5, tenureYears: 20 })
    : null;

  async function handleShare() {
    try {
      const url = window.location.href;
      if (navigator.share) {
        await navigator.share({ title: property?.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShareNote('Link copied');
        setTimeout(() => setShareNote(''), 2500);
      }
    } catch {
      // Ignore share cancellation.
    }
  }

  return (
    <div className="page-shell py-8 space-y-10">
      {/* 1. BREADCRUMBS & TOP BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500">
        <div className="flex items-center gap-1.5 font-medium">
          <Link href="/" className="hover:text-brand-800">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href={`/properties?city=${property.location?.city}`} className="hover:text-brand-800">
            {property.location?.city}
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-stone-800 font-bold truncate max-w-[200px] sm:max-w-xs">
            {property.title}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (navigator.share) {
                navigator.share({ title: property.title, url: window.location.href });
              } else {
                navigator.clipboard.writeText(window.location.href);
                alert('Listing link copied to clipboard!');
              }
            }}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-stone-200 text-stone-700 bg-white hover:bg-stone-50 font-bold transition"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </button>

          <button
            onClick={() => setIsReportModalOpen(true)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-stone-200 text-rose-600 bg-white hover:bg-rose-50 font-bold transition"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Report</span>
          </button>
        </div>
      </div>

      {/* 2. MEDIA GALLERY */}
      <PropertyGallery media={property.media || []} title={property.title} />

      {/* 3. MAIN CONTENT & SIDEBAR GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Column (Details) */}
        <div className="lg:col-span-8 min-w-0 space-y-8">
          {/* Header Info */}
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="bg-[var(--sage)] text-[var(--action)] text-[11px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                {property.transaction_type === 'buy' ? 'For Sale' : property.transaction_type === 'rent' ? 'For Rent' : 'Commercial Lease'}
              </span>

              {property.is_verified && (
                <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  Verified Listing
                </span>
              )}

              {property.attributes?.rera_id && (
                <span className="bg-stone-100 text-stone-700 text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full">
                  RERA: {property.attributes.rera_id}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold text-stone-900 leading-snug tracking-tight">
              {property.title}
            </h1>

            <div className="flex items-center gap-1.5 text-xs text-stone-500 mt-2 font-medium">
              <MapPin className="w-4 h-4 text-brand-700 shrink-0" />
              <span>
                {property.location?.locality}, {property.location?.city}, {property.location?.state} -{' '}
                {property.location?.pin_code}
              </span>
            </div>
          </div>

          {/* Key Specifications Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-5 rounded-2xl border border-stone-200 shadow-sm text-xs">
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                Carpet Area
              </span>
              <div className="font-extrabold text-stone-800 text-sm flex items-center gap-1">
                <Maximize2 className="w-4 h-4 text-brand-700" />
                <span>{formatArea(property.attributes?.carpet_area || 0, property.attributes?.area_unit)}</span>
              </div>
            </div>

            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                Configuration
              </span>
              <div className="font-extrabold text-stone-800 text-sm flex items-center gap-1">
                <Bed className="w-4 h-4 text-brand-700" />
                <span>
                  {property.attributes?.bedrooms ? `${property.attributes.bedrooms} BHK` : 'Commercial'}
                </span>
              </div>
            </div>

            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                Furnishing
              </span>
              <div className="font-extrabold text-stone-800 text-sm capitalize">
                {property.attributes?.furnishing_status?.replace('_', ' ') || 'Unfurnished'}
              </div>
            </div>

            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                Floor Position
              </span>
              <div className="font-extrabold text-stone-800 text-sm">
                Floor {property.attributes?.floor_number || 1} of {property.attributes?.total_floors || 10}
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-3">
            <h3 className="font-bold text-sm uppercase tracking-wider text-stone-800">
              Property Description
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed whitespace-pre-line">
              {property.description}
            </p>
          </div>

          {/* Comprehensive Specifications */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-stone-800">
              Detailed Specifications
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-3 gap-x-6 text-xs divide-y divide-stone-100 sm:divide-y-0">
              <div>
                <span className="text-slate-600 block text-[11px]">Super Built-up Area:</span>
                <span className="font-bold text-stone-800">
                  {property.attributes?.super_built_up_area ? formatArea(property.attributes.super_built_up_area, property.attributes.area_unit) : '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-600 block text-[11px]">Bathrooms:</span>
                <span className="font-bold text-stone-800">{property.attributes?.bathrooms || 1}</span>
              </div>
              <div>
                <span className="text-slate-600 block text-[11px]">Balconies:</span>
                <span className="font-bold text-stone-800">{property.attributes?.balconies || 0}</span>
              </div>
              <div>
                <span className="text-slate-600 block text-[11px]">Facing Direction:</span>
                <span className="font-bold text-stone-800">{property.attributes?.facing || 'East'}</span>
              </div>
              <div>
                <span className="text-slate-600 block text-[11px]">Age of Property:</span>
                <span className="font-bold text-stone-800">{property.attributes?.age_of_property || 'New'}</span>
              </div>
              <div>
                <span className="text-slate-600 block text-[11px]">Possession / Available:</span>
                <span className="font-bold text-stone-800">
                  {property.attributes?.available_from || 'Immediate'}
                </span>
              </div>
            </div>
          </div>

          {/* Amenities & Utilities */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-stone-800">
              Amenities &amp; Conveniences
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {(property.attributes?.amenities || []).map((amenity) => (
                <div
                  key={amenity}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-stone-50 text-stone-700 text-xs font-semibold border border-stone-100"
                >
                  <Check className="w-3.5 h-3.5 text-brand-700 shrink-0" />
                  <span>{amenity}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Map & Location Privacy Representation */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm uppercase tracking-wider text-stone-800">
                Location &amp; Vicinity
              </h3>
              {property.location?.hide_exact_address && (
                <div className="flex items-center gap-1 text-[11px] font-semibold text-stone-500 bg-stone-100 px-2.5 py-1 rounded-full">
                  <Lock className="w-3 h-3 text-slate-600" />
                  <span>Approximate Map Radius (Privacy Enabled)</span>
                </div>
              )}
            </div>

            {property.location ? <PropertyDetailMap
              latitude={property.location.latitude}
              longitude={property.location.longitude}
              locality={property.location?.locality || ''}
              city={property.location?.city || ''}
              hideExactAddress={Boolean(property.location.hide_exact_address)}
            /> : <p className="text-sm">Location unavailable.</p>}
          </div>
        </div>

        {/* Right Column: Sticky Pricing & Lister Contact Card */}
        <div className="lg:col-span-4 sticky top-24 space-y-6">
          {/* Price Box */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-[var(--shadow)] space-y-5">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                {isRent ? 'Expected Monthly Rent' : 'Expected Asking Price'}
              </span>
              <div className="text-3xl font-semibold text-brand-800 tracking-tight">
                {priceDisplay}
              </div>
              {pricePerSqFt && (
                <div className="text-xs text-stone-500 font-semibold mt-0.5">{pricePerSqFt}{listingRateSuffix(property)}</div>
              )}
            </div>

            {/* Maintenance & Charges */}
            <div className="p-3 rounded-xl bg-stone-50 border border-stone-100 text-xs space-y-1 text-stone-600">
              <div className="flex justify-between">
                <span>Maintenance Charges:</span>
                <span className="font-bold text-stone-800">
                  {property.maintenance_charge ? `₹${property.maintenance_charge} / mo` : 'Included'}
                </span>
              </div>
              {isRental && (
                <>
                  {totalMonthlyRental !== null && <div className="flex justify-between">
                    <span>Estimated monthly cost</span>
                    <span className="font-bold text-[var(--action)]">
                      ₹{formatIndianNumber(Math.round(totalMonthlyRental))} / mo
                    </span>
                  </div>}
                  <div className="flex justify-between">
                    <span>Security Deposit:</span>
                    <span className="font-bold text-stone-800">
                      {formatIndianPrice(property.security_deposit || 0)}
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between">
                <span>Price Negotiable:</span>
                <span className="font-bold text-stone-800">{property.is_negotiable ? 'Yes' : 'Fixed'}</span>
              </div>
              <div className="flex justify-between">
                <span>Listed By:</span>
                <span className="font-bold capitalize text-stone-800">{property.seller_type}</span>
              </div>
            </div>

            {sampleEmi && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--sage)] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between font-semibold text-[var(--heading)]">
                  <span>Est. EMI (80% loan, 8.5%, 20 yrs)</span>
                  <span>₹{formatIndianNumber(sampleEmi.monthlyEmi)} / mo</span>
                </div>
                <Link href={`/tools?tool=emi&price=${property.price}`} className="inline-block font-semibold text-[var(--action)] underline">
                  Customize in EMI Calculator →
                </Link>
              </div>
            )}

            {property.attributes?.carpet_area && (
              <div className="space-y-1 rounded-xl border border-[var(--border)] bg-[var(--sage)] p-3 text-xs">
                <p className="font-semibold text-[var(--heading)]">Area conversion</p>
                <p>{formatArea(property.attributes.carpet_area, property.attributes.area_unit)}
                  {squareFeet !== null && property.attributes.area_unit !== 'sq_ft' && ` · ${formatArea(squareFeet, 'sq_ft')}`}
                  {property.attributes.regional_convention && property.attributes.regional_convention !== 'standard'
                    && ` · ${AREA_CONVENTIONS[property.attributes.regional_convention]?.label}`}</p>
                <Link href={areaToolsHref(property.attributes.carpet_area, property.attributes.area_unit, property.attributes.regional_convention)}
                  className="inline-block font-semibold text-[var(--action)] underline">Open area converter</Link>
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-2">
              <button
                onClick={() => setIsInquiryModalOpen(true)}
                className="w-full py-3.5 bg-[var(--mint)] hover:bg-[var(--sage)] text-[var(--action)] rounded-xl text-xs font-bold tracking-wide uppercase shadow-md transition"
              >
                Send Inquiry &amp; Request Visit
              </button>

              {favoriteError && <p role="alert" className="text-xs text-red-700">{favoriteError}</p>}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      router.push(`/auth/login?next=${encodeURIComponent(window.location.pathname)}`);
                      return;
                    }
                    setFavoriteError('');
                    void toggleFavorite(property.id, !isFavorited).catch(() => setFavoriteError('Could not update favourites. Try again.'));
                  }}
                  disabled={pendingFavorites.has(property.id)}
                  aria-pressed={isFavorited}
                  className="ui-button ui-button-secondary !min-h-10 text-xs"
                >
                  <Heart size={14} className={isFavorited ? 'fill-rose-600 text-rose-600' : ''} />
                  <span>{isFavorited ? 'Saved' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleCompare(property)}
                  className="ui-button ui-button-secondary !min-h-10 text-xs"
                >
                  <GitCompareArrows size={14} />
                  <span>{compared ? 'Compared' : 'Compare'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="ui-button ui-button-secondary !min-h-10 text-xs"
                >
                  <Share2 size={14} />
                  <span>{shareNote || 'Share'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsReportModalOpen(true)}
                  className="ui-button ui-button-secondary !min-h-10 text-xs text-red-700"
                >
                  <AlertTriangle size={14} />
                  <span>Report</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. SIMILAR LISTINGS */}
      {similarListings.length > 0 && <section className="pt-10 border-t border-stone-200">
        <h3 className="text-xl font-semibold text-stone-900 mb-6">Similar Properties You May Like</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {similarListings.map((sim) => (
            <PropertyCard key={sim.id} property={sim} />
          ))}
        </div>
      </section>}

      {/* INQUIRY MODAL */}
      <PropertyInquiryModal
        property={property}
        isOpen={isInquiryModalOpen}
        onClose={() => setIsInquiryModalOpen(false)}
      />

      {/* REPORT MODAL */}
      <ReportModal
        property={property}
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
      />
    </div>
  );
}
