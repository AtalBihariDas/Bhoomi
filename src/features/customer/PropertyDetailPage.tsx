'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Property Detail Page Component
// ==============================================================================

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Property } from '@/types';
import { PropertyGallery } from '@/components/property/PropertyGallery';
import { PropertyInquiryModal } from '@/components/property/PropertyInquiryModal';
import { ReportModal } from '@/components/property/ReportModal';
import { PropertyCard } from '@/components/property/PropertyCard';
import { INITIAL_PROPERTIES } from '@/lib/data/mockData';
import {
  formatIndianPrice,
  formatPricePerSqFt,
  formatArea,
  formatIndianDate,
} from '@/lib/formatters';
import {
  Bed,
  Bath,
  Maximize2,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Building,
  Compass,
  FileText,
  AlertTriangle,
  MessageCircle,
  Phone,
  Share2,
  Lock,
  Eye,
  Check,
  ChevronRight,
} from 'lucide-react';

export default function PropertyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [property, setProperty] = useState<Property | null>(null);
  const [isInquiryModalOpen, setIsInquiryModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadProperty() {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/properties/${id}`);
        const data = await res.json();
        if (data.success && data.data) {
          setProperty(data.data);
        } else {
          // Fallback to in-memory seed if id matches
          const match = INITIAL_PROPERTIES.find((p) => p.id === id || p.slug === id);
          if (match) setProperty(match);
        }
      } catch (err) {
        const match = INITIAL_PROPERTIES.find((p) => p.id === id || p.slug === id);
        if (match) setProperty(match);
      } finally {
        setIsLoading(false);
      }
    }

    if (id) {
      loadProperty();
    }
  }, [id]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-xs text-stone-500 font-semibold">
        Loading property details...
      </div>
    );
  }

  if (!property) {
    return (
      <div className="max-w-xl mx-4 sm:mx-auto my-12 p-6 bg-white rounded-2xl border border-stone-200 text-center space-y-4">
        <h2 className="text-xl font-bold text-stone-900">Property Listing Not Found</h2>
        <p className="text-xs text-stone-500">
          This listing may have been sold, archived, or is currently under moderation review.
        </p>
        <Link
          href="/properties"
          className="inline-block px-5 py-2.5 bg-[var(--mint)] text-[var(--action)] rounded-xl text-xs font-bold"
        >
          Return to Marketplace
        </Link>
      </div>
    );
  }

  const isRent = property.transaction_type === 'rent';
  const isLease = property.transaction_type === 'lease';
  const priceDisplay = formatIndianPrice(property.price, { perMonth: isRent || isLease });
  const pricePerSqFt = property.attributes?.carpet_area
    ? formatPricePerSqFt(property.price, property.attributes.carpet_area)
    : '';

  const whatsappMessage = encodeURIComponent(
    `Hello ${property.lister?.full_name || 'Owner'}, I am contacting you regarding your Bhoomi listing: "${property.title}" in ${property.location?.locality}, ${property.location?.city} (${priceDisplay}). Please share more details.`
  );
  const whatsappUrl = `https://wa.me/${(property.lister?.phone || '+919876543210').replace(/[^0-9]/g, '')}?text=${whatsappMessage}`;

  const similarListings = INITIAL_PROPERTIES.filter(
    (p) => p.id !== property.id && p.status === 'published'
  ).slice(0, 3);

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
                  {property.attributes?.super_built_up_area || property.attributes?.carpet_area} sq.ft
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

            <div className="aspect-[21/9] w-full rounded-xl bg-stone-100 border border-stone-200 relative overflow-hidden flex items-center justify-center">
              {/* Map snapshot placeholder with coordinates pill */}
              <div className="absolute inset-0 bg-[radial-gradient(#173F35_1px,transparent_1px)] [background-size:12px_12px] opacity-15" />
              <div className="relative text-center p-4 bg-white/95 rounded-2xl border border-stone-200 shadow-lg max-w-sm space-y-1.5 backdrop-blur-sm">
                <MapPin className="w-6 h-6 text-brand-700 mx-auto" />
                <div className="font-bold text-xs text-stone-900">
                  {property.location?.locality}, {property.location?.city}
                </div>
                <p className="text-[11px] text-stone-500 leading-snug">
                  Coordinates: {property.location?.latitude.toFixed(4)}, {property.location?.longitude.toFixed(4)}
                </p>
                <Link
                  href={`/properties?city=${property.location?.city}`}
                  className="inline-block mt-2 text-[11px] font-bold text-brand-800 underline"
                >
                  View in Synchronized Interactive Map &rarr;
                </Link>
              </div>
            </div>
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
                <div className="text-xs text-stone-500 font-semibold mt-0.5">{pricePerSqFt}</div>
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
              {isRent && (
                <div className="flex justify-between">
                  <span>Security Deposit:</span>
                  <span className="font-bold text-stone-800">
                    {formatIndianPrice(property.security_deposit || 0)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Price Negotiable:</span>
                <span className="font-bold text-stone-800">{property.is_negotiable ? 'Yes' : 'Fixed'}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-2">
              <button
                onClick={() => setIsInquiryModalOpen(true)}
                className="w-full py-3.5 bg-[var(--mint)] hover:bg-[var(--sage)] text-[var(--action)] rounded-xl text-xs font-bold tracking-wide uppercase shadow-md transition"
              >
                Send Inquiry &amp; Request Visit
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 bg-[var(--sage)] hover:bg-[var(--mint)] text-[var(--action)] rounded-xl text-xs font-bold tracking-wide flex items-center justify-center gap-2 shadow-sm transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chat on WhatsApp</span>
              </a>

              <a
                href={`tel:${property.lister?.phone || '+919876543210'}`}
                className="w-full py-3 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition"
              >
                <Phone className="w-4 h-4 text-stone-600" />
                <span>Call Lister</span>
              </a>
            </div>

            {/* Lister Identity Card */}
            <div className="pt-4 border-t border-stone-100 flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[var(--mint)] text-[var(--action)] flex items-center justify-center font-bold text-sm shadow-inner shrink-0">
                {property.lister?.full_name.substring(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xs text-stone-900 truncate">
                  {property.lister?.full_name}
                </div>
                <div className="text-[11px] text-stone-500 capitalize">
                  {property.seller_type} • Member on Bhoomi
                </div>
                {property.lister?.phone_verified && (
                  <div className="flex items-center gap-1 text-[10px] text-emerald-700 font-bold mt-0.5">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    <span>Phone Verified Lister</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. SIMILAR LISTINGS */}
      <section className="pt-10 border-t border-stone-200">
        <h3 className="text-xl font-semibold text-stone-900 mb-6">Similar Properties You May Like</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {similarListings.map((sim) => (
            <PropertyCard key={sim.id} property={sim} />
          ))}
        </div>
      </section>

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
