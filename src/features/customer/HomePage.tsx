'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowRight, Calculator, IndianRupee, MapPin, Ruler, Search, ShieldCheck } from 'lucide-react';
import { PropertyGrid } from '@/components/property/PropertyGrid';
import { Card, Button, EmptyState, Input, ListingSkeleton, Segmented, Select } from '@/components/ui/primitives';
import { TOP_INDIAN_CITIES } from '@/lib/data/indianCities';
import { buildRecommendationParams, getRecentlyViewed } from '@/lib/personalization/storage';
import type { Property } from '@/types';

const intents = [
  { value: 'buy', label: 'Buy' },
  { value: 'rent', label: 'Rent' },
  { value: 'plot', label: 'Land' },
  { value: 'pg', label: 'Student Accommodation' },
] as const;

export default function HomePage() {
  const router = useRouter();
  const [intent, setIntent] = useState<(typeof intents)[number]['value']>('buy');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('all');
  const [budget, setBudget] = useState('');
  const [properties, setProperties] = useState<Property[]>([]);
  const [recommended, setRecommended] = useState<Property[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');

  useEffect(() => {
    const controller = new AbortController();
    const recent = getRecentlyViewed();
    const recParams = buildRecommendationParams(recent);

    Promise.all([
      fetch('/api/properties?limit=8', { signal: controller.signal }).then(async (r) => {
        if (!r.ok) throw new Error('Property search is unavailable');
        return r.json();
      }),
      fetch(`/api/properties?${recParams.toString()}`, { signal: controller.signal }).then(async (r) =>
        r.ok ? r.json() : { data: [] }
      ),
    ])
      .then(([recentRes, recRes]) => {
        const recentList = (recentRes.data ?? []) as Property[];
        const recList = (recRes.data ?? []) as Property[];
        setProperties(recentList);
        setRecommended(recList.length > 0 ? recList : recentList.slice(0, 4));
        setStatus('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('unavailable');
      });
    return () => controller.abort();
  }, []);

  function search(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams({ type: intent === 'plot' ? 'buy' : intent });
    if (location.trim()) params.set('query', location.trim());
    if (intent === 'plot') params.set('category', 'plot_land');
    else if (category !== 'all') params.set('category', category);
    if (budget) params.set('maxPrice', budget);
    router.push(`/properties?${params}`);
  }

  return (
    <div className="page-shell space-y-12 pt-5 sm:space-y-14 sm:pt-8">
      <section
        aria-labelledby="home-heading"
        className="grid overflow-hidden rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[var(--sage)] to-[#faf8f3] lg:grid-cols-[1.05fr_1fr]"
      >
        <div className="min-w-0 px-4 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-12 xl:px-14">
          <h1
            id="home-heading"
            className="max-w-[13ch] text-[clamp(2rem,4.1vw,4rem)] font-semibold leading-[1.08] tracking-[-.055em]"
          >
            Find your place in India.
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed sm:text-base">
            Search homes, land, student stays and commercial spaces by location and budget.
          </p>

          <Card className="mt-6 p-3.5 sm:p-5">
            <Segmented
              label="Listing intent"
              options={intents}
              value={intent}
              onChange={setIntent}
              className="grid grid-cols-2 min-[460px]:flex [&>button]:px-2"
            />
            <form onSubmit={search} className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label="Location"
                  placeholder="City, locality or PIN code"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                />
              </div>
              <Select
                label="Property type"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                disabled={intent === 'plot'}
              >
                <option value="all">All property types</option>
                <option value="apartment">Apartment</option>
                <option value="villa">Villa</option>
                <option value="builder_floor">Builder floor</option>
                <option value="studio">Studio / PG room</option>
                <option value="commercial_office">Commercial office</option>
                <option value="plot_land">Residential plot / Land</option>
                <option value="penthouse">Penthouse</option>
              </Select>
              <Select label="Maximum budget" value={budget} onChange={(event) => setBudget(event.target.value)}>
                <option value="">Any budget</option>
                <option value="25000">₹25,000 / mo</option>
                <option value="5000000">₹50 lakh</option>
                <option value="10000000">₹1 crore</option>
                <option value="20000000">₹2 crore</option>
                <option value="50000000">₹5 crore</option>
                <option value="100000000">₹10 crore</option>
              </Select>
              <Button type="submit" className="sm:col-span-2">
                <Search size={18} aria-hidden="true" /> Search properties
              </Button>
            </form>
          </Card>
        </div>
        <div className="relative order-first min-h-36 sm:min-h-60 lg:order-last lg:min-h-full">
          <Image
            src="/images/home-exterior.jpg"
            alt="Contemporary home with warm lights and a landscaped garden"
            fill
            sizes="(max-width: 1023px) 100vw, 680px"
            preload
            className="object-cover"
          />
        </div>
      </section>

      <section aria-labelledby="city-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="city-heading" className="section-title">
            Browse by city
          </h2>
          <Link href="/properties" className="ui-button ui-button-quiet !px-1">
            All listings <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
          {TOP_INDIAN_CITIES.map((city) => (
            <Link
              key={city.id}
              href={`/properties?city=${encodeURIComponent(city.name)}`}
              className="ui-card group flex min-h-20 items-center gap-3 px-3 py-3 transition-shadow hover:shadow-[var(--shadow-raised)]"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--sage)] text-[var(--action)]">
                <MapPin aria-hidden="true" size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-[var(--heading)]">{city.name}</span>
                <span className="block text-xs">{city.state}</span>
              </span>
              <ArrowRight
                aria-hidden="true"
                size={15}
                className="hidden shrink-0 text-[var(--action)] transition-transform group-hover:translate-x-0.5 xl:block"
              />
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="recent-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="recent-heading" className="section-title">
            Recently listed properties
          </h2>
          <Link href="/properties" className="ui-button ui-button-quiet !px-1">
            Explore all <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        {status === 'loading' ? (
          <ListingSkeleton />
        ) : status === 'unavailable' ? (
          <p role="alert" className="ui-card p-5">
            Listings are temporarily unavailable.
          </p>
        ) : properties.length === 0 ? (
          <EmptyState
            title="No listings yet"
            description="Published properties will appear here as soon as owners list them."
            action={
              <Link href="/list-property" className="ui-button ui-button-primary">
                List a property <ArrowRight size={16} aria-hidden="true" />
              </Link>
            }
          />
        ) : (
          <PropertyGrid properties={properties} />
        )}
      </section>

      {recommended.length > 0 && (
        <section aria-labelledby="recommended-heading">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 id="recommended-heading" className="section-title flex items-center gap-2">
              <ShieldCheck size={20} className="text-[var(--action)]" aria-hidden="true" />
              Recommended for you
            </h2>
            <Link href="/properties?verified=true" className="ui-button ui-button-quiet !px-1">
              Verified listings <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <PropertyGrid properties={recommended} />
        </section>
      )}

      <section aria-labelledby="tools-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="tools-heading" className="section-title">
            Property Tools
          </h2>
          <Link href="/tools" className="ui-button ui-button-quiet !px-1">
            Open all tools <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Link href="/tools?tool=emi" className="ui-card flex items-start gap-3 p-5 transition-shadow hover:shadow-[var(--shadow-raised)]">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--sage)] text-[var(--action)]">
              <Calculator size={19} aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-semibold text-[var(--heading)]">EMI Calculator</h3>
              <p className="mt-1 text-sm text-[var(--muted)]">Estimate monthly loan payments and total interest.</p>
            </div>
          </Link>
          <Link href="/tools?tool=affordability" className="ui-card flex items-start gap-3 p-5 transition-shadow hover:shadow-[var(--shadow-raised)]">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--sage)] text-[var(--action)]">
              <IndianRupee size={19} aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-semibold text-[var(--heading)]">Home Affordability</h3>
              <p className="mt-1 text-sm text-[var(--muted)]">Calculate your comfortable property budget from income.</p>
            </div>
          </Link>
          <Link href="/tools?tool=area" className="ui-card flex items-start gap-3 p-5 transition-shadow hover:shadow-[var(--shadow-raised)]">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--sage)] text-[var(--action)]">
              <Ruler size={19} aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-semibold text-[var(--heading)]">Land Area Converter</h3>
              <p className="mt-1 text-sm text-[var(--muted)]">Convert sq.ft, Gaj, Guntha, Acre, and Marla.</p>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
