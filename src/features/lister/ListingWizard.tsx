'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Multi-Step Property Listing Wizard with Draft Saving & Moderation Queue
// ==============================================================================

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/context';
import {
  TransactionType,
  PropertyCategory,
  FurnishingStatus,
  SellerType,
  AreaUnit,
  PropertyMedia,
} from '@/types';
import { TOP_INDIAN_CITIES, ALL_INDIAN_STATES, AMENITIES_LIST } from '@/lib/data/indianCities';
import { formatIndianPrice } from '@/lib/formatters';
import {
  Building2,
  MapPin,
  Compass,
  DollarSign,
  CheckSquare,
  Image as ImageIcon,
  ShieldCheck,
  Eye,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Save,
  Lock,
} from 'lucide-react';
import Link from 'next/link';
import { GoogleLocationPicker } from '@/features/maps/GoogleLocationPicker';

export function ListingWizard() {
  const router = useRouter();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Form State
  const [transactionType, setTransactionType] = useState<TransactionType>('buy');
  const [category, setCategory] = useState<PropertyCategory>('apartment');
  const [sellerType, setSellerType] = useState<SellerType>(user?.seller_type || 'owner');

  // Location State
  const [state, setState] = useState('Maharashtra');
  const [city, setCity] = useState('Mumbai');
  const [locality, setLocality] = useState('');
  const [subLocality, setSubLocality] = useState('');
  const [societyName, setSocietyName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [landmark, setLandmark] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [latitude, setLatitude] = useState(19.076);
  const [longitude, setLongitude] = useState(72.8777);

  // Specifications
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [bedrooms, setBedrooms] = useState(2);
  const [bathrooms, setBathrooms] = useState(2);
  const [balconies, setBalconies] = useState(1);
  const [carpetArea, setCarpetArea] = useState(1150);
  const [superBuiltUpArea, setSuperBuiltUpArea] = useState(1450);
  const [areaUnit, setAreaUnit] = useState<AreaUnit>('sq_ft');
  const [furnishing, setFurnishing] = useState<FurnishingStatus>('semi_furnished');
  const [floorNumber, setFloorNumber] = useState(5);
  const [totalFloors, setTotalFloors] = useState(15);
  const [facing, setFacing] = useState('East');
  const [ageOfProperty, setAgeOfProperty] = useState('1-3 years');
  const [reraId, setReraId] = useState('');

  // Financials
  const [price, setPrice] = useState(15000000); // 1.5 Cr default
  const [maintenanceCharge, setMaintenanceCharge] = useState(5000);
  const [securityDeposit, setSecurityDeposit] = useState(0);
  const [isNegotiable, setIsNegotiable] = useState(true);

  // Amenities
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([
    'Lift',
    'Power Backup',
    '24x7 Security',
    'Covered Parking',
  ]);

  const [mediaList, setMediaList] = useState<{ storage_path: string; url: string; caption: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [draftHydrated, setDraftHydrated] = useState(false);

  const draftKey = user ? `bhoomi:listing-draft:v1:${user.id}` : null;

  useEffect(() => {
    try {
      window.localStorage.removeItem('bhoomi:listing-draft:v1');
      if (!draftKey) return;
      const raw = window.localStorage.getItem(draftKey);
      if (raw) {
        const d = JSON.parse(raw);
        if (d.currentStep) setCurrentStep(d.currentStep);
        if (d.transactionType) setTransactionType(d.transactionType);
        if (d.category) setCategory(d.category);
        if (d.sellerType) setSellerType(d.sellerType);
        if (typeof d.state === 'string') setState(d.state);
        if (typeof d.city === 'string') setCity(d.city);
        if (typeof d.locality === 'string') setLocality(d.locality);
        if (typeof d.subLocality === 'string') setSubLocality(d.subLocality);
        if (typeof d.societyName === 'string') setSocietyName(d.societyName);
        if (typeof d.pinCode === 'string') setPinCode(d.pinCode);
        if (typeof d.landmark === 'string') setLandmark(d.landmark);
        if (typeof d.addressLine === 'string') setAddressLine(d.addressLine);
        if (typeof d.latitude === 'number') setLatitude(d.latitude);
        if (typeof d.longitude === 'number') setLongitude(d.longitude);
        if (typeof d.title === 'string') setTitle(d.title);
        if (typeof d.description === 'string') setDescription(d.description);
        if (typeof d.bedrooms === 'number') setBedrooms(d.bedrooms);
        if (typeof d.bathrooms === 'number') setBathrooms(d.bathrooms);
        if (typeof d.balconies === 'number') setBalconies(d.balconies);
        if (typeof d.carpetArea === 'number') setCarpetArea(d.carpetArea);
        if (typeof d.superBuiltUpArea === 'number') setSuperBuiltUpArea(d.superBuiltUpArea);
        if (d.areaUnit) setAreaUnit(d.areaUnit);
        if (d.furnishing) setFurnishing(d.furnishing);
        if (typeof d.floorNumber === 'number') setFloorNumber(d.floorNumber);
        if (typeof d.totalFloors === 'number') setTotalFloors(d.totalFloors);
        if (typeof d.facing === 'string') setFacing(d.facing);
        if (typeof d.ageOfProperty === 'string') setAgeOfProperty(d.ageOfProperty);
        if (typeof d.reraId === 'string') setReraId(d.reraId);
        if (typeof d.price === 'number') setPrice(d.price);
        if (typeof d.maintenanceCharge === 'number') setMaintenanceCharge(d.maintenanceCharge);
        if (typeof d.securityDeposit === 'number') setSecurityDeposit(d.securityDeposit);
        if (typeof d.isNegotiable === 'boolean') setIsNegotiable(d.isNegotiable);
        if (Array.isArray(d.selectedAmenities)) setSelectedAmenities(d.selectedAmenities);
      }
    } catch {
      // Ignore malformed draft storage.
    } finally {
      setDraftHydrated(true);
    }
  }, [draftKey]);

  useEffect(() => {
    if (!draftHydrated || submissionSuccess || !draftKey) return;
    try {
      window.localStorage.setItem(
        draftKey,
        JSON.stringify({
          currentStep,
          transactionType,
          category,
          sellerType,
          state,
          city,
          locality,
          subLocality,
          societyName,
          pinCode,
          landmark,
          addressLine,
          latitude,
          longitude,
          title,
          description,
          bedrooms,
          bathrooms,
          balconies,
          carpetArea,
          superBuiltUpArea,
          areaUnit,
          furnishing,
          floorNumber,
          totalFloors,
          facing,
          ageOfProperty,
          reraId,
          price,
          maintenanceCharge,
          securityDeposit,
          isNegotiable,
          selectedAmenities,
        })
      );
    } catch {
      // Ignore storage quota errors.
    }
  }, [
    draftHydrated,
    draftKey,
    submissionSuccess,
    currentStep,
    transactionType,
    category,
    sellerType,
    state,
    city,
    locality,
    subLocality,
    societyName,
    pinCode,
    landmark,
    addressLine,
    latitude,
    longitude,
    title,
    description,
    bedrooms,
    bathrooms,
    balconies,
    carpetArea,
    superBuiltUpArea,
    areaUnit,
    furnishing,
    floorNumber,
    totalFloors,
    facing,
    ageOfProperty,
    reraId,
    price,
    maintenanceCharge,
    securityDeposit,
    isNegotiable,
    selectedAmenities,
  ]);

  async function uploadPhoto(file: File) {
    if (uploading || mediaList.length >= 10) return;
    setUploading(true);
    setErrorMessage('');
    try {
      const response = await fetch('/api/property-images', { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setMediaList((current) => [...current, { storage_path: result.data.storage_path, url: URL.createObjectURL(file), caption: file.name.slice(0,160) }]);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  }

  const toggleAmenity = (name: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(name) ? prev.filter((a) => a !== name) : [...prev, name]
    );
  };

  const steps = [
    { num: 1, label: 'Intent & Category' },
    { num: 2, label: 'Location' },
    { num: 3, label: 'Coordinates' },
    { num: 4, label: 'Specifications' },
    { num: 5, label: 'Pricing' },
    { num: 6, label: 'Amenities' },
    { num: 7, label: 'Photos' },
    { num: 8, label: 'Review & Submit' },
  ];

  const handleSaveOrSubmit = async (status: 'draft' | 'pending_review') => {
    setErrorMessage('');

    if (!user) {
      setErrorMessage('Please sign in to save or submit a listing.');
      return;
    }

    if (!title.trim()) {
      setErrorMessage('Please provide a property title.');
      return;
    }

    if (!locality.trim() || !city.trim()) {
      setErrorMessage('City and locality are mandatory.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        title,
        description: description || `${bedrooms} BHK ${category} in ${locality}, ${city}`,
        transaction_type: transactionType,
        property_category: category,
        seller_type: sellerType,
        price,
        maintenance_charge: maintenanceCharge,
        security_deposit: securityDeposit,
        is_negotiable: isNegotiable,
        status,
        location: {
          state,
          city,
          locality,
          sub_locality: subLocality,
          project_society_name: societyName,
          pin_code: pinCode,
          landmark,
          address_line: addressLine || `${societyName}, ${locality}, ${city}`,
          latitude,
          longitude,
        },
        attributes: {
          bedrooms,
          bathrooms,
          balconies,
          carpet_area: carpetArea,
          super_built_up_area: superBuiltUpArea,
          area_unit: areaUnit,
          furnishing_status: furnishing,
          floor_number: floorNumber,
          total_floors: totalFloors,
          facing,
          age_of_property: ageOfProperty,
          rera_id: reraId || undefined,
          amenities: selectedAmenities,
        },
        media: mediaList.map(({ storage_path, caption }) => ({ storage_path, caption })),
      };

      const res = await fetch('/api/properties', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save property listing.');
      }

      try {
        if (draftKey) window.localStorage.removeItem(draftKey);
      } catch {
        // Ignore storage errors.
      }
      setSubmissionSuccess(true);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error occurred during submission.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submissionSuccess) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-white rounded-2xl border border-stone-200 shadow-[var(--shadow)] text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-semibold text-stone-900">Listing Queued for Review!</h2>
        <p className="text-stone-600 text-sm leading-relaxed max-w-lg mx-auto">
          Your property has been registered and placed in the moderation review queue.
          Our compliance team verifies RERA details and coordinate accuracy. You can monitor its approval status
          and inquiries in your <strong>Lister Dashboard</strong>.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
          <Link
            href="/dashboard"
            className="px-6 py-2.5 bg-[var(--mint)] text-[var(--action)] rounded-xl text-xs font-bold hover:bg-[var(--sage)] transition"
          >
            Go to My Dashboard
          </Link>
          <Link
            href="/properties"
            className="px-6 py-2.5 bg-stone-100 text-stone-700 rounded-xl text-xs font-bold hover:bg-stone-200 transition"
          >
            Browse Marketplace
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto my-8 px-4 sm:px-6">
      {/* Wizard Header */}
      <div className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
              List Your Property
            </h1>
          </div>
          <button
            onClick={() => handleSaveOrSubmit('draft')}
            disabled={isSubmitting || uploading}
            className="ui-button ui-button-secondary"
          >
            <Save className="w-4 h-4 text-stone-500" />
            <span>Save Draft</span>
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mt-6">
          <div className="flex justify-between text-[11px] font-bold text-stone-500 mb-1.5">
            <span>
              Step {currentStep} of {steps.length}: {steps[currentStep - 1].label}
            </span>
            <span>{Math.round((currentStep / steps.length) * 100)}% Completed</span>
          </div>
          <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden">
            <div
              className="bg-[var(--accent)] h-full transition-all duration-300 rounded-full"
              style={{ width: `${(currentStep / steps.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">Action Required:</div>
            <div>{errorMessage}</div>

          </div>
        </div>
      )}

      {/* Wizard Step Container */}
      <div className="ui-card space-y-6 p-4 sm:p-8">
        {/* STEP 1: Intent & Category */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-stone-900">1. What are you listing today?</h2>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-2">Transaction Type</label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { label: 'Sell Property', val: 'buy' },
                  { label: 'Rent Out', val: 'rent' },
                  { label: 'Commercial Lease', val: 'lease' },
                ].map((t) => (
                  <button
                    key={t.val}
                    type="button"
                    onClick={() => setTransactionType(t.val as TransactionType)}
                    className={`py-3 px-4 rounded-2xl text-xs font-bold border text-center transition ${
                      transactionType === t.val
                        ? 'bg-[var(--mint)] text-[var(--action)] border-brand-800 shadow-sm'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-2">Property Category</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { label: 'Apartment / Flat', val: 'apartment' },
                  { label: 'Independent Villa', val: 'villa' },
                  { label: 'Residential Plot / Land', val: 'plot_land' },
                  { label: 'Commercial Office Space', val: 'commercial_office' },
                  { label: 'Commercial Shop / Retail', val: 'commercial_shop' },
                  { label: 'Luxury Penthouse', val: 'penthouse' },
                ].map((c) => (
                  <button
                    key={c.val}
                    type="button"
                    onClick={() => setCategory(c.val as PropertyCategory)}
                    className={`py-3 px-3 rounded-2xl text-xs font-semibold border text-center transition ${
                      category === c.val
                        ? 'bg-[var(--mint)] text-[var(--action)] border-brand-800 shadow-sm'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-2">You are listing as:</label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { label: 'Property Owner', val: 'owner' },
                  { label: 'RERA Certified Agent', val: 'agent' },
                  { label: 'Builder / Developer', val: 'builder' },
                ].map((s) => (
                  <button
                    key={s.val}
                    type="button"
                    onClick={() => setSellerType(s.val as SellerType)}
                    className={`py-2.5 px-3 rounded-2xl text-xs font-semibold border text-center transition ${
                      sellerType === s.val
                        ? 'bg-[var(--mint)] text-[var(--heading)] border-stone-900'
                        : 'bg-stone-50 text-stone-700 border-stone-200'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Location */}
        {currentStep === 2 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-stone-900">2. Where is your property located?</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-state-union-territory">State / Union Territory</label>
                <select id="listingwizard-state-union-territory"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-stone-200 bg-stone-50 text-stone-800"
                >
                  {ALL_INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-city">City</label>
                <select id="listingwizard-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-stone-200 bg-stone-50 text-stone-800"
                >
                  {TOP_INDIAN_CITIES.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-locality-sector">Locality / Sector</label>
                <input id="listingwizard-locality-sector"
                  type="text"
                  required
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g. Bandra West / Whitefield / Cyber City"
                  className="w-full text-xs p-3 rounded-xl border border-stone-200"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-sub-locality-street">Sub-Locality / Street</label>
                <input id="listingwizard-sub-locality-street"
                  type="text"
                  value={subLocality}
                  onChange={(e) => setSubLocality(e.target.value)}
                  placeholder="e.g. Perry Cross Road / Sector 24"
                  className="w-full text-xs p-3 rounded-xl border border-stone-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-society-project-building-name">Society / Project / Building Name</label>
                <input id="listingwizard-society-project-building-name"
                  type="text"
                  value={societyName}
                  onChange={(e) => setSocietyName(e.target.value)}
                  placeholder="e.g. Silver Sands Residences"
                  className="w-full text-xs p-3 rounded-xl border border-stone-200"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-pin-code-6-digits">PIN Code (6 Digits)</label>
                <input id="listingwizard-pin-code-6-digits"
                  type="text"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  placeholder="e.g. 400050"
                  className="w-full text-xs p-3 rounded-xl border border-stone-200"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-full-address-internal-record">Full Address (Internal Record)</label>
              <input id="listingwizard-full-address-internal-record"
                type="text"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="Door/Flat No., Tower, Street address"
                className="w-full text-xs p-3 rounded-xl border border-stone-200"
              />
            </div>

            {/* Privacy Toggle */}
            <p className="text-sm">Bhoomi shows approximate coordinates publicly and keeps the precise location private.</p>
          </div>
        )}

        {/* STEP 3: Map Coordinates */}
        {currentStep === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-stone-900">3. Map Coordinates Pinning</h2>
            <p className="text-xs text-stone-500">
              Pinpoint the geographic location of your property on Google Maps for PostGIS spatial searches and nearby buyer discovery.
            </p>

            <GoogleLocationPicker
              latitude={latitude}
              longitude={longitude}
              city={city}
              onChange={(newLat, newLng) => {
                setLatitude(newLat);
                setLongitude(newLng);
              }}
            />

            <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-latitude">Latitude</label>
                <input id="listingwizard-latitude"
                  type="number"
                  step="0.000001"
                  value={latitude}
                  onChange={(e) => setLatitude(Number(e.target.value))}
                  className="w-full text-xs p-3 rounded-xl border border-stone-200 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-longitude">Longitude</label>
                <input id="listingwizard-longitude"
                  type="number"
                  step="0.000001"
                  value={longitude}
                  onChange={(e) => setLongitude(Number(e.target.value))}
                  className="w-full text-xs p-3 rounded-xl border border-stone-200 font-mono"
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-brand-50/60 border border-brand-100 text-xs text-brand-900 flex items-center gap-2 font-medium">
              <MapPin className="w-4 h-4 text-brand-700 shrink-0" />
              <span>
                Location confirmed for: <strong>{city}</strong> ({latitude.toFixed(6)}, {longitude.toFixed(6)})
              </span>
            </div>
          </div>
        )}

        {/* STEP 4: Specifications */}
        {currentStep === 4 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-stone-900">4. Specifications &amp; Measurements</h2>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-listing-headline-title">Listing Headline / Title</label>
              <input id="listingwizard-listing-headline-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Spacious 3 BHK Sea-Facing Residence with Balcony"
                className="w-full text-xs p-3 rounded-xl border border-stone-200 font-semibold text-stone-900"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-bedrooms">Bedrooms</label>
                <select id="listingwizard-bedrooms"
                  value={bedrooms}
                  onChange={(e) => setBedrooms(Number(e.target.value))}
                  className="w-full text-xs p-3 rounded-xl border border-stone-200 bg-stone-50"
                >
                  {[0, 1, 2, 3, 4, 5].map((b) => (
                    <option key={b} value={b}>
                      {b} BHK
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-bathrooms">Bathrooms</label>
                <select id="listingwizard-bathrooms"
                  value={bathrooms}
                  onChange={(e) => setBathrooms(Number(e.target.value))}
                  className="w-full text-xs p-3 rounded-xl border border-stone-200 bg-stone-50"
                >
                  {[1, 2, 3, 4, 5, 6].map((b) => (
                    <option key={b} value={b}>
                      {b} Baths
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-balconies">Balconies</label>
                <select id="listingwizard-balconies"
                  value={balconies}
                  onChange={(e) => setBalconies(Number(e.target.value))}
                  className="w-full text-xs p-3 rounded-xl border border-stone-200 bg-stone-50"
                >
                  {[0, 1, 2, 3, 4].map((b) => (
                    <option key={b} value={b}>
                      {b} Balconies
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Carpet Area</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={carpetArea}
                    onChange={(e) => setCarpetArea(Number(e.target.value))}
                    className="w-full text-xs p-3 rounded-xl border border-stone-200"
                  />
                  <select
                    value={areaUnit}
                    onChange={(e) => setAreaUnit(e.target.value as AreaUnit)}
                    className="text-xs p-3 rounded-xl border border-stone-200 bg-stone-50 font-bold"
                  >
                    <option value="sq_ft">Sq. Ft</option>
                    <option value="sq_yard">Sq. Yards (Gaj)</option>
                    <option value="guntha">Guntha</option>
                    <option value="acre">Acres</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-super-built-up-area">Super Built-up Area</label>
                <input id="listingwizard-super-built-up-area"
                  type="number"
                  value={superBuiltUpArea}
                  onChange={(e) => setSuperBuiltUpArea(Number(e.target.value))}
                  className="w-full text-xs p-3 rounded-xl border border-stone-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-furnishing-status">Furnishing Status</label>
                <select id="listingwizard-furnishing-status"
                  value={furnishing}
                  onChange={(e) => setFurnishing(e.target.value as FurnishingStatus)}
                  className="w-full text-xs p-3 rounded-xl border border-stone-200 bg-stone-50"
                >
                  <option value="fully_furnished">Fully Furnished</option>
                  <option value="semi_furnished">Semi-Furnished</option>
                  <option value="unfurnished">Unfurnished</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-facing">Facing</label>
                <select id="listingwizard-facing"
                  value={facing}
                  onChange={(e) => setFacing(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-stone-200 bg-stone-50"
                >
                  {['East', 'West', 'North', 'South', 'North-East', 'North-West'].map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-rera-number-if-applicable">RERA Number (if applicable)</label>
                <input id="listingwizard-rera-number-if-applicable"
                  type="text"
                  value={reraId}
                  onChange={(e) => setReraId(e.target.value)}
                  placeholder="e.g. P51800009842"
                  className="w-full text-xs p-3 rounded-xl border border-stone-200 uppercase"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: Pricing */}
        {currentStep === 5 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-stone-900">5. Pricing &amp; Financial Terms</h2>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {transactionType === 'buy' ? 'Expected Sale Price (INR ₹)' : 'Expected Monthly Rent (INR ₹)'}
              </label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full text-base font-semibold p-3.5 rounded-xl border border-stone-300 text-stone-900"
              />
              <div className="mt-2 text-xs font-bold text-emerald-800">
                Formatted: {formatIndianPrice(price, { perMonth: transactionType !== 'buy' })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-monthly-maintenance">Monthly Maintenance (₹)</label>
                <input id="listingwizard-monthly-maintenance"
                  type="number"
                  value={maintenanceCharge}
                  onChange={(e) => setMaintenanceCharge(Number(e.target.value))}
                  className="w-full text-xs p-3 rounded-xl border border-stone-200"
                />
              </div>

              {transactionType !== 'buy' && (
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="listingwizard-security-deposit">Security Deposit (₹)</label>
                  <input id="listingwizard-security-deposit"
                    type="number"
                    value={securityDeposit}
                    onChange={(e) => setSecurityDeposit(Number(e.target.value))}
                    className="w-full text-xs p-3 rounded-xl border border-stone-200"
                  />
                </div>
              )}
            </div>

            <label className="flex items-center gap-2 cursor-pointer pt-2">
              <input
                type="checkbox"
                checked={isNegotiable}
                onChange={(e) => setIsNegotiable(e.target.checked)}
                className="w-4 h-4 accent-brand-800 rounded"
              />
              <span className="text-xs font-semibold text-stone-800">Price is negotiable</span>
            </label>
          </div>
        )}

        {/* STEP 6: Amenities */}
        {currentStep === 6 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-stone-900">6. Amenities &amp; Society Features</h2>
            <p className="text-xs text-stone-500">
              Select all available conveniences to help verified buyers find your property.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
              {AMENITIES_LIST.map((amenity) => {
                const isSelected = selectedAmenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => toggleAmenity(amenity)}
                    className={`p-3 rounded-xl text-xs font-semibold text-left border transition flex items-center justify-between ${
                      isSelected
                        ? 'bg-brand-50 text-brand-900 border-brand-700 font-bold'
                        : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <span>{amenity}</span>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-brand-700" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 7: Photos */}
        {currentStep === 7 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-stone-900">7. Property Photographs</h2>

            <label className="block space-y-2 text-sm">
              <span>Upload a JPEG, PNG or WebP photo, up to 4 MB</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" className="ui-field"
                disabled={uploading || mediaList.length >= 10} onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadPhoto(file);
                  event.target.value = '';
                }} />
            </label>
            {uploading && <p role="status">Uploading photo…</p>}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {mediaList.map((m, idx) => (
                <div
                  key={m.storage_path}
                  className="relative aspect-[16/10] rounded-xl overflow-hidden border border-stone-200 group"
                >
                  <img src={m.url} alt={m.caption} className="w-full h-full object-cover" />
                  <button type="button" className="absolute bottom-1 right-1 ui-button ui-button-secondary !px-2" onClick={() => {
                    URL.revokeObjectURL(m.url);
                    setMediaList((current) => current.filter((photo) => photo.storage_path !== m.storage_path));
                  }}>Remove</button>
                  <div className="absolute top-2 left-2 bg-white text-[var(--action)] text-[10px] font-bold px-2 py-0.5 rounded">
                    {idx === 0 ? 'Cover Photo' : `Photo ${idx + 1}`}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 8: Review & Submit */}
        {currentStep === 8 && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-stone-900">8. Review &amp; Submit for Moderation</h2>

            {/* Lister Identity Badge */}
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase text-stone-500">Lister Identity</span>
                <div className="text-sm font-bold text-stone-900">{user?.full_name}</div>
                <div className="text-xs text-stone-500">{user?.email}</div>
              </div>

            </div>

            {/* Summary Grid */}
            <div className="border border-stone-200 rounded-2xl divide-y divide-stone-100 text-xs">
              <div className="p-3.5 flex justify-between">
                <span className="text-stone-500">Listing Title:</span>
                <span className="font-bold text-stone-900">{title}</span>
              </div>
              <div className="p-3.5 flex justify-between">
                <span className="text-stone-500">Category &amp; Type:</span>
                <span className="font-bold capitalize">
                  {transactionType} • {category.replace('_', ' ')}
                </span>
              </div>
              <div className="p-3.5 flex justify-between">
                <span className="text-stone-500">Location:</span>
                <span className="font-bold">
                  {locality}, {city}, {state}
                </span>
              </div>
              <div className="p-3.5 flex justify-between">
                <span className="text-stone-500">Asking Price / Rent:</span>
                <span className="font-bold text-brand-800 text-sm">
                  {formatIndianPrice(price, { perMonth: transactionType !== 'buy' })}
                </span>
              </div>
              <div className="p-3.5 flex justify-between">
                <span className="text-stone-500">Area:</span>
                <span className="font-bold">{carpetArea} sq.ft</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-brand-50 border border-brand-100 text-xs text-brand-900 leading-relaxed space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-brand-800" />
                Moderation Policy:
              </div>
              <p>
                Submitted listings stay private until a moderator approves them.
              </p>
            </div>
          </div>
        )}

        {/* Wizard Controls Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-6">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={() => setCurrentStep(currentStep - 1)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          {currentStep < steps.length ? (
            <button
              type="button"
              onClick={() => setCurrentStep(currentStep + 1)}
              className="flex items-center gap-1.5 px-6 py-2.5 bg-[var(--mint)] hover:bg-[var(--sage)] text-[var(--action)] rounded-xl text-xs font-bold transition shadow-sm"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSaveOrSubmit('pending_review')}
              disabled={isSubmitting || uploading}
              className="flex items-center gap-1.5 px-6 py-2.5 bg-[var(--mint)] hover:bg-[var(--sage)] text-[var(--action)] rounded-xl text-xs font-bold transition shadow-md disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Submitting...' : 'Submit Listing for Moderation'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
