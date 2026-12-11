'use client';

import React, { useEffect, useState, type DragEvent } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  MapPin,
  RefreshCw,
  Save,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/lib/auth/context';
import { Button, Card, Input, Segmented, Select, Status } from '@/components/ui/primitives';
import { AreaUnitFields } from '@/features/calculators/AreaConverter';
import { areaToolsHref, convertArea, unitConventions } from '@/features/calculators/area';
import { LocationPicker } from '@/features/maps/LocationPicker';
import { formatArea, formatIndianNumber, formatIndianPrice } from '@/lib/formatters';
import type { AreaConvention, AreaUnit, FurnishingStatus, PropertyCategory, SellerType, TransactionType } from '@/types';
import {
  PROPERTY_OPTIONS,
  calculateMonthlyTotalRent,
  calculatePricePerSqFt,
  compressImageForUpload,
  computeListingQuality,
  isLandProperty,
  isStudentProperty,
} from './listingUtils';

interface UploadedPhoto {
  storage_path: string;
  url: string;
  caption: string;
  sizeKb: number;
}

interface DuplicateMatch {
  id: string;
  title: string;
  status: string;
  city: string;
  locality: string;
}

const GENERAL_AMENITIES = [
  'Parking',
  'Water Supply',
  'Electricity Backup',
  'Balcony',
  'Lift',
  '24x7 Security',
  'Park / Garden',
  'Gym',
];

const STUDENT_FACILITIES = [
  'Wi-Fi',
  'Food Availability',
  'Attached Bathroom',
  'Roommate Availability',
  'Study Table',
  'Laundry',
];

const STEP_LABELS = [
  { num: 1, label: 'Property Details' },
  { num: 2, label: 'Location & Pricing' },
  { num: 3, label: 'Photos & Publish' },
] as const;

export function ListingWizard() {
  const { user } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState<'draft' | 'pending_review' | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Step 1: Property details
  const [transactionType, setTransactionType] = useState<TransactionType>('buy');
  const [propertyOptionId, setPropertyOptionId] = useState<string>('apartment');
  const [sellerType, setSellerType] = useState<SellerType>(user?.seller_type || 'owner');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [area, setArea] = useState(1100);
  const [builtUpArea, setBuiltUpArea] = useState(0);
  const [areaUnit, setAreaUnit] = useState<AreaUnit>('sq_ft');
  const [areaConvention, setAreaConvention] = useState<AreaConvention>('standard');
  const [bedrooms, setBedrooms] = useState(2);
  const [bathrooms, setBathrooms] = useState(2);
  const [furnishing, setFurnishing] = useState<FurnishingStatus>('semi_furnished');
  const [amenities, setAmenities] = useState<string[]>(['Parking', 'Water Supply', 'Electricity Backup']);
  const [utilities, setUtilities] = useState<string[]>([]);

  // Step 2: Location & pricing
  const [state, setState] = useState('Maharashtra');
  const [city, setCity] = useState('Mumbai');
  const [locality, setLocality] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [hideExactAddress, setHideExactAddress] = useState(true);
  const [latitude, setLatitude] = useState(19.076);
  const [longitude, setLongitude] = useState(72.8777);

  const [price, setPrice] = useState(8500000);
  const [securityDeposit, setSecurityDeposit] = useState(0);
  const [maintenanceCharge, setMaintenanceCharge] = useState(0);
  const [electricityCharge, setElectricityCharge] = useState(0);
  const [otherCharge, setOtherCharge] = useState(0);
  const [isNegotiable, setIsNegotiable] = useState(true);
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);

  // Step 3: Photos & upload state
  const [mediaList, setMediaList] = useState<UploadedPhoto[]>([]);
  const [uploadProgress, setUploadProgress] = useState<string>('');
  const [failedFile, setFailedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [draftHydrated, setDraftHydrated] = useState(false);
  const draftKey = user ? `bhoomi:listing-draft:v1:${user.id}` : null;

  const selectedOption = PROPERTY_OPTIONS.find((o) => o.id === propertyOptionId) ?? PROPERTY_OPTIONS[0];
  const category: PropertyCategory = selectedOption.category;
  const isLand = isLandProperty(category);
  const isStudent = isStudentProperty(transactionType, propertyOptionId);
  const isRental = transactionType === 'rent' || transactionType === 'lease' || transactionType === 'pg';

  // Restore user-scoped draft on mount
  useEffect(() => {
    try {
      window.localStorage.removeItem('bhoomi:listing-draft:v1');
      if (!draftKey) return;
      const raw = window.localStorage.getItem(draftKey);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.step === 1 || d.step === 2 || d.step === 3) setStep(d.step);
      if (d.transactionType) setTransactionType(d.transactionType);
      if (d.propertyOptionId) setPropertyOptionId(d.propertyOptionId);
      if (d.sellerType) setSellerType(d.sellerType);
      if (typeof d.title === 'string') setTitle(d.title);
      if (typeof d.description === 'string') setDescription(d.description);
      if (typeof d.area === 'number') setArea(d.area);
      if (typeof d.builtUpArea === 'number') setBuiltUpArea(d.builtUpArea);
      if (d.areaUnit && unitConventions(d.areaUnit).length) {
        setAreaUnit(d.areaUnit);
        setAreaConvention(unitConventions(d.areaUnit).includes(d.areaConvention) ? d.areaConvention : unitConventions(d.areaUnit)[0]);
      }
      if (typeof d.bedrooms === 'number') setBedrooms(d.bedrooms);
      if (typeof d.bathrooms === 'number') setBathrooms(d.bathrooms);
      if (d.furnishing) setFurnishing(d.furnishing);
      if (Array.isArray(d.amenities)) setAmenities(d.amenities);
      if (Array.isArray(d.utilities)) setUtilities(d.utilities);
      if (typeof d.state === 'string') setState(d.state);
      if (typeof d.city === 'string') setCity(d.city);
      if (typeof d.locality === 'string') setLocality(d.locality);
      if (typeof d.pinCode === 'string') setPinCode(d.pinCode);
      if (typeof d.addressLine === 'string') setAddressLine(d.addressLine);
      if (typeof d.hideExactAddress === 'boolean') setHideExactAddress(d.hideExactAddress);
      if (typeof d.latitude === 'number') setLatitude(d.latitude);
      if (typeof d.longitude === 'number') setLongitude(d.longitude);
      if (typeof d.price === 'number') setPrice(d.price);
      if (typeof d.securityDeposit === 'number') setSecurityDeposit(d.securityDeposit);
      if (typeof d.maintenanceCharge === 'number') setMaintenanceCharge(d.maintenanceCharge);
      if (typeof d.electricityCharge === 'number') setElectricityCharge(d.electricityCharge);
      if (typeof d.otherCharge === 'number') setOtherCharge(d.otherCharge);
      if (typeof d.isNegotiable === 'boolean') setIsNegotiable(d.isNegotiable);
    } catch {
      // Ignore malformed draft storage.
    } finally {
      setDraftHydrated(true);
    }
  }, [draftKey]);

  // Auto-save user-scoped draft
  useEffect(() => {
    if (!draftHydrated || submissionStatus || !draftKey) return;
    try {
      window.localStorage.setItem(
        draftKey,
        JSON.stringify({
          step,
          transactionType,
          propertyOptionId,
          sellerType,
          title,
          description,
          area,
          builtUpArea,
          areaUnit,
          areaConvention,
          bedrooms,
          bathrooms,
          furnishing,
          amenities,
          utilities,
          state,
          city,
          locality,
          pinCode,
          addressLine,
          hideExactAddress,
          latitude,
          longitude,
          price,
          securityDeposit,
          maintenanceCharge,
          electricityCharge,
          otherCharge,
          isNegotiable,
        })
      );
    } catch {
      // Ignore storage quota errors.
    }
  }, [
    draftHydrated,
    draftKey,
    submissionStatus,
    step,
    transactionType,
    propertyOptionId,
    sellerType,
    title,
    description,
    area,
    builtUpArea,
    areaUnit,
    areaConvention,
    bedrooms,
    bathrooms,
    furnishing,
    amenities,
    utilities,
    state,
    city,
    locality,
    pinCode,
    addressLine,
    hideExactAddress,
    latitude,
    longitude,
    price,
    securityDeposit,
    maintenanceCharge,
    electricityCharge,
    otherCharge,
    isNegotiable,
  ]);

  // Check for potential duplicates when entering Step 3 or updating location/title
  useEffect(() => {
    if (!user || !title.trim() || !locality.trim()) {
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch('/api/properties/duplicates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            title: title.trim(),
            locality: locality.trim(),
            category,
            latitude,
            longitude,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success && Array.isArray(data.data) && !controller.signal.aborted) {
          setDuplicates(data.data);
        }
      } catch {
        // Ignore transient duplicate check failures.
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [user, title, locality, category, latitude, longitude]);

  function toggleItem(list: string[], setter: React.Dispatch<React.SetStateAction<string[]>>, item: string) {
    setter(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  }

  async function handleFiles(files: FileList | File[]) {
    const incoming = Array.from(files);
    if (incoming.length === 0) return;
    setErrorMessage('');
    setFailedFile(null);

    const remaining = 6 - mediaList.length;
    if (remaining <= 0) {
      setErrorMessage('Maximum of 6 property images reached.');
      return;
    }

    for (const file of incoming.slice(0, remaining)) {
      try {
        setUploadProgress(`Compressing ${file.name}…`);
        const compressed = await compressImageForUpload(file);
        if (compressed.size > 4 * 1024 * 1024) {
          throw new Error('Compressed image still exceeds 4 MB.');
        }

        setUploadProgress(`Uploading ${compressed.name} (${Math.round(compressed.size / 1024)} KB)…`);
        const res = await fetch('/api/property-images', {
          method: 'POST',
          headers: { 'Content-Type': compressed.type },
          body: compressed,
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || 'Upload failed.');

        setMediaList((prev) => [
          ...prev,
          {
            storage_path: result.data.storage_path,
            url: URL.createObjectURL(compressed),
            caption: file.name.slice(0, 160),
            sizeKb: Math.round(compressed.size / 1024),
          },
        ]);
      } catch (err) {
        setFailedFile(file);
        setErrorMessage(err instanceof Error ? err.message : 'Photo upload failed.');
        break;
      } finally {
        setUploadProgress('');
      }
    }
  }

  async function removePhoto(index: number) {
    const target = mediaList[index];
    if (!target) return;
    setMediaList((prev) => prev.filter((_, idx) => idx !== index));
    try {
      await fetch('/api/property-images', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storage_path: target.storage_path }),
      });
    } catch {
      // Ignore cleanup errors for transient network issues.
    }
  }

  function makeCover(index: number) {
    if (index <= 0 || index >= mediaList.length) return;
    setMediaList((prev) => {
      const next = [...prev];
      const [picked] = next.splice(index, 1);
      return [picked, ...next];
    });
  }

  function movePhoto(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= mediaList.length) return;
    setMediaList((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  }

  const quality = computeListingQuality({
    title,
    description,
    price,
    area,
    state,
    city,
    locality,
    pinCode,
    photoCount: mediaList.length,
    hasContactOrLocation: Boolean(addressLine.trim() || (latitude && longitude)),
  });

  const monthlyTotal = calculateMonthlyTotalRent({
    rent: price,
    maintenance: maintenanceCharge,
    electricity: electricityCharge,
    otherCharges: otherCharge,
  });

  const pricePerSqFt = calculatePricePerSqFt({ price, area, unit: areaUnit, convention: areaConvention });
  const normalizedArea = convertArea(area, areaUnit, 'sq_m', areaConvention);

  async function submitListing(status: 'draft' | 'pending_review') {
    setErrorMessage('');
    if (!user) {
      setErrorMessage('Please sign in to save or publish a listing.');
      return;
    }
    if (!title.trim()) {
      setErrorMessage('Please enter a property title.');
      setStep(1);
      return;
    }
    if (!state.trim() || !city.trim() || !locality.trim() || !/^[1-9]\d{5}$/.test(pinCode.trim())) {
      setErrorMessage('Please complete state, city, locality, and a valid 6-digit Indian PIN code.');
      setStep(2);
      return;
    }

    setIsSubmitting(true);
    try {
      const combinedAmenities = Array.from(new Set([...amenities, ...utilities]));
      const payload = {
        title: title.trim(),
        description:
          description.trim() ||
          `${selectedOption.label} in ${locality.trim()}, ${city.trim()}`,
        transaction_type: transactionType,
        property_category: category,
        subtype: selectedOption.subtype,
        seller_type: sellerType,
        price,
        maintenance_charge: maintenanceCharge + electricityCharge + otherCharge,
        security_deposit: isRental ? securityDeposit : 0,
        is_negotiable: isNegotiable,
        status,
        rental_frequency: isRental ? 'month' : undefined,
        location: {
          state: state.trim(),
          city: city.trim(),
          locality: locality.trim(),
          pin_code: pinCode.trim(),
          address_line: addressLine.trim() || `${locality.trim()}, ${city.trim()}`,
          hide_exact_address: hideExactAddress,
          latitude,
          longitude,
        },
        attributes: {
          bedrooms: isLand ? undefined : bedrooms,
          bathrooms: isLand ? undefined : bathrooms,
          carpet_area: area,
          super_built_up_area: !isLand && builtUpArea > 0 ? builtUpArea : undefined,
          area_unit: areaUnit,
          furnishing_status: isLand ? 'unfurnished' : furnishing,
          measurement_type: isLand ? 'land' : 'carpet',
          regional_convention: areaConvention,
          amenities: combinedAmenities,
          utilities,
        },
        media: mediaList.map(({ storage_path, caption }) => ({ storage_path, caption })),
      };

      const res = await fetch('/api/properties', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Could not save property listing.');
      }

      try {
        if (draftKey) window.localStorage.removeItem(draftKey);
      } catch {
        // Ignore storage errors.
      }
      setSubmissionStatus(status);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submissionStatus) {
    return (
      <Card className="mx-auto my-8 max-w-2xl space-y-5 p-8 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[var(--sage)] text-[var(--action)]">
          <CheckCircle2 size={32} />
        </div>
        <h2 className="text-2xl font-semibold text-[var(--heading)]">
          {submissionStatus === 'draft' ? 'Draft Saved!' : 'Listing Queued for Review!'}
        </h2>
        <p className="mx-auto max-w-md text-sm text-[var(--muted)]">
          {submissionStatus === 'draft'
            ? 'Your listing draft is saved to your account. You can finish and submit it anytime from My Properties.'
            : 'Your property has been submitted to moderation. Once approved, it will appear in public search.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/my-properties" className="ui-button ui-button-primary">
            Manage My Properties
          </Link>
          <Link href="/dashboard" className="ui-button ui-button-secondary">
            Go to Dashboard
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="section-title">Post a Property</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Complete the 3-step form. Your progress auto-saves as a draft while you switch modes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Status tone={quality.percentage >= 80 ? 'success' : 'pending'}>
            Quality {quality.percentage}%
          </Status>
        </div>
      </div>

      {/* 3-Step Indicator */}
      <nav aria-label="Listing steps" className="grid grid-cols-3 gap-2">
        {STEP_LABELS.map((item) => {
          const active = step === item.num;
          const completed = step > item.num;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => setStep(item.num)}
              className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                active
                  ? 'border-[var(--action)] bg-[var(--sage)] text-[var(--action)]'
                  : completed
                    ? 'border-[var(--border)] bg-white text-[var(--heading)]'
                    : 'border-[var(--border)] bg-[var(--canvas)] text-[var(--muted)]'
              }`}
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white text-xs font-bold text-[var(--heading)]">
                {item.num}
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1fr_19rem]">
        <Card className="space-y-6 p-5 sm:p-6">
          {errorMessage && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMessage}
            </p>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-[var(--heading)]">Step 1: Property Details</h2>

              <div className="space-y-2">
                <span className="block text-sm font-medium text-[var(--heading)]">Transaction Type</span>
                <Segmented
                  label="Transaction type"
                  value={transactionType}
                  onChange={(val) => setTransactionType(val as TransactionType)}
                  options={[
                    { value: 'buy', label: 'Sell' },
                    { value: 'rent', label: 'Rent' },
                    { value: 'lease', label: 'Lease' },
                    { value: 'pg', label: 'PG / Student' },
                  ]}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Property Type"
                  value={propertyOptionId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setPropertyOptionId(nextId);
                    if (['pg', 'hostel'].includes(nextId)) setTransactionType('pg');
                  }}
                >
                  {PROPERTY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </Select>

                <Select
                  label="Listed By"
                  value={sellerType}
                  onChange={(e) => setSellerType(e.target.value as SellerType)}
                >
                  <option value="owner">Property Owner</option>
                  <option value="agent">Real Estate Agent</option>
                  <option value="builder">Builder / Developer</option>
                </Select>
              </div>

              <Input
                label="Property Title"
                placeholder="e.g. Sunlit 2BHK Apartment near Indiranagar Metro"
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              <label className="block space-y-1.5">
                <span className="block text-sm font-medium text-[var(--heading)]">Description</span>
                <textarea
                  className="ui-field min-h-28"
                  maxLength={6000}
                  placeholder="Describe layout, natural light, nearby landmarks, and rules…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label={isLand ? 'Plot Area' : 'Carpet Area'}
                  type="number"
                  min={1}
                  step="any"
                  value={area}
                  onChange={(e) => setArea(Number(e.target.value) || 0)}
                />
                {!isLand && (
                  <Input
                    label="Built-up Area (optional)"
                    type="number"
                    min={0}
                    step="any"
                    value={builtUpArea}
                    onChange={(e) => setBuiltUpArea(Number(e.target.value) || 0)}
                  />
                )}
                <AreaUnitFields unit={areaUnit} convention={areaConvention} onChange={(unit, convention) => {
                  setAreaUnit(unit);
                  setAreaConvention(convention);
                }} />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                {normalizedArea > 0 && <p>Normalized area {formatArea(normalizedArea, 'sq_m')}</p>}
                <Link className="font-semibold text-[var(--action)] underline" href={areaToolsHref(area, areaUnit, areaConvention)}
                  target="_blank" rel="noopener noreferrer">Open area converter (new tab)</Link>
              </div>

              {!isLand && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Bedrooms"
                    type="number"
                    min={0}
                    max={50}
                    value={bedrooms}
                    onChange={(e) => setBedrooms(Number(e.target.value) || 0)}
                  />
                  <Input
                    label="Bathrooms"
                    type="number"
                    min={0}
                    max={50}
                    value={bathrooms}
                    onChange={(e) => setBathrooms(Number(e.target.value) || 0)}
                  />
                  <Select
                    label="Furnishing"
                    value={furnishing}
                    onChange={(e) => setFurnishing(e.target.value as FurnishingStatus)}
                  >
                    <option value="unfurnished">Unfurnished</option>
                    <option value="semi_furnished">Semi-Furnished</option>
                    <option value="fully_furnished">Fully Furnished</option>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <span className="block text-sm font-medium text-[var(--heading)]">Amenities & Utilities</span>
                <div className="flex flex-wrap gap-2">
                  {GENERAL_AMENITIES.map((item) => {
                    const active = amenities.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleItem(amenities, setAmenities, item)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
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

              {isStudent && (
                <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--sage)] p-4">
                  <span className="block text-sm font-semibold text-[var(--heading)]">
                    Student Accommodation Facilities
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {STUDENT_FACILITIES.map((item) => {
                      const active = utilities.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleItem(utilities, setUtilities, item)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-[var(--action)] bg-[var(--action)] text-white'
                              : 'border-[var(--border)] bg-white text-[var(--body)]'
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-[var(--heading)]">Step 2: Location & Pricing</h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="State"
                  placeholder="e.g. Karnataka"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                />
                <Input
                  label="City"
                  placeholder="e.g. Bengaluru"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
                <Input
                  label="Locality / Sector"
                  placeholder="e.g. Indiranagar"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                />
                <Input
                  label="Postal / PIN Code"
                  placeholder="6 digits e.g. 560038"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                />
              </div>

              <Input
                label="Street Address / Landmark"
                placeholder="House / Flat No., Street, Society"
                maxLength={300}
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
              />

              <label className="flex items-center gap-2.5 text-sm text-[var(--heading)]">
                <input
                  type="checkbox"
                  checked={hideExactAddress}
                  onChange={(e) => setHideExactAddress(e.target.checked)}
                  className="h-4 w-4 rounded border-[var(--border)]"
                />
                Hide exact street address in public listings (recommended for privacy)
              </label>

              <div className="space-y-2 rounded-xl border border-[var(--border)] p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--heading)]">
                  <MapPin size={16} className="text-[var(--action)]" />
                  Location Coordinates
                </div>
                <LocationPicker
                  city={city}
                  latitude={latitude}
                  longitude={longitude}
                  onChange={(lat, lng) => {
                    setLatitude(lat);
                    setLongitude(lng);
                  }}
                />
                <div className="grid gap-4 pt-2 sm:grid-cols-2">
                  <Input
                    label="Latitude"
                    type="number"
                    step="0.0001"
                    value={latitude}
                    onChange={(e) => setLatitude(Number(e.target.value) || 0)}
                  />
                  <Input
                    label="Longitude"
                    type="number"
                    step="0.0001"
                    value={longitude}
                    onChange={(e) => setLongitude(Number(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={isRental ? 'Monthly Rent (₹)' : 'Asking Price (₹)'}
                  type="number"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value) || 0)}
                />
                {isRental && (
                  <Input
                    label="Security Deposit (₹)"
                    type="number"
                    min={0}
                    value={securityDeposit}
                    onChange={(e) => setSecurityDeposit(Number(e.target.value) || 0)}
                  />
                )}
                <Input
                  label="Maintenance Charges / mo (₹)"
                  type="number"
                  min={0}
                  value={maintenanceCharge}
                  onChange={(e) => setMaintenanceCharge(Number(e.target.value) || 0)}
                />
                {isRental && (
                  <>
                    <Input
                      label="Electricity Charges / mo (₹)"
                      type="number"
                      min={0}
                      value={electricityCharge}
                      onChange={(e) => setElectricityCharge(Number(e.target.value) || 0)}
                    />
                    <Input
                      label="Other Recurring Charges / mo (₹)"
                      type="number"
                      min={0}
                      value={otherCharge}
                      onChange={(e) => setOtherCharge(Number(e.target.value) || 0)}
                    />
                  </>
                )}
              </div>

              <label className="flex items-center gap-2.5 text-sm text-[var(--heading)]">
                <input
                  type="checkbox"
                  checked={isNegotiable}
                  onChange={(e) => setIsNegotiable(e.target.checked)}
                  className="h-4 w-4 rounded border-[var(--border)]"
                />
                Price is negotiable
              </label>

              <Card className="grid gap-3 bg-[var(--sage)] p-4 sm:grid-cols-2">
                {isRental ? (
                  <div>
                    <p className="text-xs font-medium text-[var(--muted)]">Calculated Total Monthly Cost</p>
                    <p className="text-lg font-bold text-[var(--heading)]">
                      ₹{formatIndianNumber(monthlyTotal)} / mo
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs font-medium text-[var(--muted)]">Asking Price</p>
                    <p className="text-lg font-bold text-[var(--heading)]">{formatIndianPrice(price)}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs font-medium text-[var(--muted)]">Price per sq.ft</p>
                  <p className="text-lg font-bold text-[var(--heading)]">
                    {pricePerSqFt > 0 ? `₹${formatIndianNumber(pricePerSqFt)} / sq.ft` : '—'}
                  </p>
                </div>
              </Card>

              {duplicates.length > 0 && (
                <div
                  role="status"
                  className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
                >
                  <p className="flex items-center gap-2 font-semibold">
                    <AlertTriangle size={16} /> Possible duplicate listing detected
                  </p>
                  <ul className="list-disc space-y-1 pl-5 text-xs">
                    {duplicates.map((dup) => (
                      <li key={dup.id}>
                        <strong>{dup.title}</strong> ({dup.locality}, {dup.city} — {dup.status})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-[var(--heading)]">Step 3: Photos & Publish</h2>

              <div
                onDragOver={(e: DragEvent<HTMLDivElement>) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e: DragEvent<HTMLDivElement>) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
                }}
                className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                  isDragging
                    ? 'border-[var(--action)] bg-[var(--sage)]'
                    : 'border-[var(--border)] bg-[var(--canvas)]'
                }`}
              >
                <ImagePlus size={28} className="mx-auto text-[var(--action)]" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-[var(--heading)]">
                  Drag & drop up to 6 photos here, or select from device
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  JPEG, PNG, or WebP. Automatically compressed to WebP (~200–300 KB) before upload.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  <label className="ui-button ui-button-primary cursor-pointer">
                    <Upload size={16} aria-hidden="true" /> Choose Photos
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      disabled={mediaList.length >= 6 || Boolean(uploadProgress)}
                      className="sr-only"
                      onChange={(e) => {
                        if (e.target.files) handleFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                {uploadProgress && (
                  <p role="status" className="mt-3 text-xs font-medium text-[var(--action)]">
                    {uploadProgress}
                  </p>
                )}
                {failedFile && (
                  <div className="mt-3">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => handleFiles([failedFile])}
                      className="!min-h-9 !px-3 text-xs"
                    >
                      <RefreshCw size={14} aria-hidden="true" /> Retry {failedFile.name}
                    </Button>
                  </div>
                )}
              </div>

              {mediaList.length > 0 && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                  {mediaList.map((item, idx) => (
                    <Card key={item.storage_path} className="overflow-hidden p-2">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[var(--canvas)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={item.url} alt={item.caption} className="h-full w-full object-cover" />
                        {idx === 0 && (
                          <span className="absolute left-2 top-2 rounded-full bg-[var(--action)] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                            Cover Photo
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-1 text-xs">
                        <span className="truncate text-[var(--muted)]">{item.sizeKb} KB</span>
                        <div className="flex items-center gap-1">
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => makeCover(idx)}
                              title="Set as cover photo"
                              className="rounded-lg p-1.5 hover:bg-[var(--sage)]"
                            >
                              <Star size={14} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => movePhoto(idx, -1)}
                            disabled={idx === 0}
                            title="Move left"
                            className="rounded-lg p-1.5 hover:bg-[var(--sage)] disabled:opacity-40"
                          >
                            <ChevronLeft size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => movePhoto(idx, 1)}
                            disabled={idx === mediaList.length - 1}
                            title="Move right"
                            className="rounded-lg p-1.5 hover:bg-[var(--sage)] disabled:opacity-40"
                          >
                            <ChevronRight size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removePhoto(idx)}
                            title="Remove photo"
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}

              {/* Complete Listing Preview */}
              <Card className="space-y-2 bg-[var(--sage)] p-4 text-sm">
                <h3 className="font-semibold text-[var(--heading)]">Listing Preview</h3>
                <p className="text-base font-bold text-[var(--heading)]">
                  {title.trim() || 'Untitled Property'}
                </p>
                <p className="text-xs text-[var(--muted)]">
                  {selectedOption.label} • {transactionType.toUpperCase()} • {locality || 'Locality'},{' '}
                  {city || 'City'} {pinCode ? `(${pinCode})` : ''}
                </p>
                <p className="font-semibold text-[var(--action)]">
                  {isRental ? `₹${formatIndianNumber(monthlyTotal)} / mo total` : formatIndianPrice(price)} •{' '}
                  {formatArea(area, areaUnit)} {!isLand ? `• ${bedrooms} BHK` : ''}
                </p>
                <p className="text-xs text-[var(--muted)]">
                  Exact street address: {hideExactAddress ? 'Hidden publicly' : 'Visible publicly'} •{' '}
                  {mediaList.length}/6 photos attached
                </p>
              </Card>
            </div>
          )}

          {/* Step Footer Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <div className="flex gap-2">
              {step > 1 && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                >
                  <ArrowLeft size={16} aria-hidden="true" /> Back
                </Button>
              )}
              <Button
                type="button"
                variant="secondary"
                disabled={isSubmitting || Boolean(uploadProgress)}
                onClick={() => submitListing('draft')}
              >
                <Save size={16} aria-hidden="true" /> Save Draft
              </Button>
            </div>

            {step < 3 ? (
              <Button type="button" onClick={() => setStep((s) => (s === 1 ? 2 : 3))}>
                Continue <ArrowRight size={16} aria-hidden="true" />
              </Button>
            ) : (
              <Button
                type="button"
                disabled={isSubmitting || Boolean(uploadProgress)}
                onClick={() => submitListing('pending_review')}
              >
                <Sparkles size={16} aria-hidden="true" />
                {isSubmitting ? 'Submitting…' : 'Submit for Approval'}
              </Button>
            )}
          </div>
        </Card>

        {/* Listing Quality Checker Sidebar */}
        <aside className="space-y-4">
          <Card className="space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--heading)]">Listing Quality Checker</h2>
              <span className="text-sm font-bold text-[var(--action)]">{quality.percentage}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[var(--canvas)]">
              <div
                className="h-full rounded-full bg-[var(--action)] transition-all duration-200"
                style={{ width: `${quality.percentage}%` }}
              />
            </div>
            {quality.hints.length === 0 ? (
              <p className="text-xs text-emerald-700">
                Ready to publish! All key details and photos are complete.
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs text-[var(--muted)]">
                {quality.hints.map((hint) => (
                  <li key={hint}>• {hint}</li>
                ))}
              </ul>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
