'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Homepage Component
// ==============================================================================

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { PropertyCard } from '@/components/property/PropertyCard';
import { TOP_INDIAN_CITIES } from '@/lib/data/indianCities';
import { Property } from '@/types';
import {
  Search,
  MapPin,
  Building2,
  ShieldCheck,
  ChevronRight,
  PlusCircle,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

export default function HomePage() {
  const router = useRouter();

  // Search Bar State
  const [activeTab, setActiveTab] = useState<'buy' | 'rent' | 'lease' | 'plot'>('buy');
  const [searchLocation, setSearchLocation] = useState('');
  const [propertyCategory, setPropertyCategory] = useState('all');
  const [maxBudget, setMaxBudget] = useState('');

  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadProperties() {
      try {
        const res = await fetch('/api/properties?limit=12');
        const data = await res.json();
        if (data.success && data.data) {
          setProperties(data.data);
        }
      } catch (err) {
        console.error('Failed to load homepage properties:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadProperties();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();

    if (activeTab === 'plot') {
      params.set('type', 'buy');
      params.set('category', 'plot_land');
    } else {
      params.set('type', activeTab);
      if (propertyCategory !== 'all') {
        params.set('category', propertyCategory);
      }
    }

    if (searchLocation.trim()) {
      params.set('query', searchLocation.trim());
    }

    if (maxBudget) {
      params.set('maxPrice', maxBudget);
    }

    router.push(`/properties?${params.toString()}`);
  };

  const featuredProperties = properties.filter((p) => p.is_featured);
  const verifiedProperties = properties.filter((p) => p.is_verified);

  return (
    <div className="space-y-16">
      {/* 1. HERO SECTION WITH RICH SEARCH BOX */}
      <section className="relative bg-brand-900 text-white pt-16 pb-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#8FC1AE_1px,transparent_1px)] [background-size:16px_16px]" />

        <div className="max-w-5xl mx-auto relative z-10 text-center space-y-6">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-800/80 border border-brand-700 text-emerald-300 text-xs font-bold tracking-wide uppercase backdrop-blur-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Pan-India Verified Real Estate Exchange</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-tight">
            Discover Verified Homes &amp; Commercial Spaces Across India
          </h1>

          <p className="text-stone-300 text-sm sm:text-base max-w-2xl mx-auto font-medium">
            Browse verified apartments, independent villas, IT office spaces, and approved plots across Indian metros with synchronized Google Maps and zero spam.
          </p>

          {/* Search Box Card */}
          <div className="max-w-4xl mx-auto mt-8 bg-white text-stone-900 rounded-3xl p-4 sm:p-6 shadow-2xl border border-stone-200">
            {/* Tabs: Buy / Rent / Commercial / Plots */}
            <div className="flex border-b border-stone-100 pb-3 gap-2 overflow-x-auto">
              {[
                { id: 'buy', label: 'Buy Residential' },
                { id: 'rent', label: 'Rent Residences' },
                { id: 'lease', label: 'Commercial IT / Retail' },
                { id: 'plot', label: 'Plots & Land' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-brand-800 text-white shadow-sm'
                      : 'text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Form Fields */}
            <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-12 gap-3 mt-4 items-center">
              {/* Location Input */}
              <div className="sm:col-span-5 text-left">
                <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                  City, Locality or PIN Code
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-brand-700 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                    placeholder="e.g. Bandra, Whitefield, Gurugram, 560066"
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-stone-200 text-xs font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-700"
                  />
                </div>
              </div>

              {/* Property Category */}
              <div className="sm:col-span-3 text-left">
                <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                  Property Type
                </label>
                <select
                  value={propertyCategory}
                  onChange={(e) => setPropertyCategory(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 text-xs font-semibold bg-stone-50 text-stone-800 focus:outline-none focus:ring-2 focus:ring-brand-700"
                >
                  <option value="all">All Categories</option>
                  <option value="apartment">Apartments / Flats</option>
                  <option value="villa">Independent Villas</option>
                  <option value="commercial_office">Commercial Offices</option>
                  <option value="plot_land">Residential Plots</option>
                  <option value="penthouse">Penthouse</option>
                </select>
              </div>

              {/* Budget */}
              <div className="sm:col-span-2 text-left">
                <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                  Max Budget
                </label>
                <select
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 text-xs font-semibold bg-stone-50 text-stone-800 focus:outline-none focus:ring-2 focus:ring-brand-700"
                >
                  <option value="">Any Budget</option>
                  <option value="5000000">₹50 Lakh</option>
                  <option value="10000000">₹1 Crore</option>
                  <option value="20000000">₹2 Crore</option>
                  <option value="50000000">₹5 Crore</option>
                  <option value="100000000">₹10 Crore</option>
                </select>
              </div>

              {/* Search Button */}
              <div className="sm:col-span-2 pt-1 sm:pt-4">
                <button
                  type="submit"
                  className="w-full py-2.5 bg-brand-800 hover:bg-brand-700 text-white rounded-xl text-xs font-bold tracking-wide transition shadow-md flex items-center justify-center gap-1.5"
                >
                  <Search className="w-4 h-4" />
                  <span>Search</span>
                </button>
              </div>
            </form>

            {/* Quick Suggestions */}
            <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-stone-100 text-xs">
              <span className="text-stone-400 font-semibold text-[11px]">Popular Searches:</span>
              {['Bandra West', 'Whitefield Bengaluru', 'DLF Cyber City', 'Gachibowli Hyderabad', 'Wakad Pune'].map(
                (loc) => (
                  <button
                    key={loc}
                    onClick={() => {
                      setSearchLocation(loc);
                      router.push(`/properties?query=${encodeURIComponent(loc)}`);
                    }}
                    className="px-2.5 py-1 rounded-full bg-stone-100 hover:bg-brand-50 hover:text-brand-800 text-stone-600 text-[11px] font-semibold transition"
                  >
                    {loc}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. POPULAR INDIAN METROS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
              Nationwide Coverage
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
              Explore Properties by Indian City
            </h2>
          </div>
          <Link
            href="/properties"
            className="text-xs font-bold text-brand-800 hover:text-brand-900 flex items-center gap-1 group"
          >
            <span>View All Cities</span>
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {TOP_INDIAN_CITIES.map((city) => (
            <Link
              key={city.id}
              href={`/properties?city=${encodeURIComponent(city.name)}`}
              className="group relative rounded-2xl overflow-hidden aspect-[4/5] bg-stone-100 shadow-sm hover:shadow-lg transition-all"
            >
              <Image
                src={city.image}
                alt={city.name}
                fill
                sizes="(max-width: 768px) 50vw, 16vw"
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 text-white">
                <h3 className="font-extrabold text-sm sm:text-base">{city.name}</h3>
                <p className="text-[10px] text-stone-300 font-medium truncate">{city.state}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. FEATURED PROPERTIES / EMPTY STATE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">
              Marketplace Inventory
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
              Featured Properties in Prime Corridors
            </h2>
          </div>
          <Link
            href="/properties"
            className="text-xs font-bold text-brand-800 hover:text-brand-900 flex items-center gap-1 group"
          >
            <span>Explore All</span>
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
          </Link>
        </div>

        {properties.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 border border-stone-200 text-center space-y-4 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-800 flex items-center justify-center mx-auto">
              <Building2 className="w-7 h-7 text-brand-800" />
            </div>
            <h3 className="text-lg font-bold text-stone-900">Clean Marketplace Inventory</h3>
            <p className="text-xs text-stone-500 max-w-md mx-auto leading-relaxed">
              All demo listings have been cleared. Be the first to list your residential or commercial property on Bhoomi and connect directly with verified buyers across India!
            </p>
            <div className="pt-2">
              <Link
                href="/list-property"
                className="inline-flex items-center gap-2 px-6 py-3 bg-brand-800 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md transition"
              >
                <PlusCircle className="w-4 h-4 text-emerald-400" />
                <span>Post Your First Property (FREE)</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {properties.slice(0, 6).map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        )}
      </section>

      {/* 4. LISTER CTA BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-brand-900 text-white rounded-3xl p-8 sm:p-12 shadow-xl border border-brand-800 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
              For Property Owners &amp; Agents
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white leading-snug">
              List Your Residential or Commercial Property For Free
            </h2>
            <p className="text-stone-300 text-xs sm:text-sm leading-relaxed">
              Connect directly with verified buyers and corporate tenants across India. No hidden broker fees,
              live WhatsApp leads, and complete audit control over your listings.
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-xs text-stone-300">
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Direct Inquiries</span>
              </div>
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Interactive Google Map Pinning</span>
              </div>
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Immutable Version History</span>
              </div>
            </div>
          </div>

          <div className="shrink-0 flex flex-col gap-3 w-full sm:w-auto">
            <Link
              href="/list-property"
              className="px-8 py-3.5 bg-amber-400 hover:bg-amber-300 text-brand-950 rounded-xl text-xs font-black tracking-wide uppercase transition shadow-lg text-center"
            >
              Post Free Property Ad
            </Link>
            <Link
              href="/dashboard"
              className="px-8 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition text-center"
            >
              View Lister Dashboard
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
