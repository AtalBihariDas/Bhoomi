'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Real Google Maps Integration with Synchronized Price Markers & Viewport Sync
// ==============================================================================

import React, { useEffect, useRef, useState } from 'react';
import { Property } from '@/types';
import { formatIndianPrice } from '@/lib/formatters';
import { setOptions, importLibrary } from '@googlemaps/js-api-loader';
import { MapPin, Key, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

interface PropertyMapProps {
  properties: Property[];
  highlightedPropertyId: string | null;
  onSelectProperty?: (property: Property) => void;
  onBoundsChange?: (bounds: { north: number; south: number; east: number; west: number }) => void;
  center?: [number, number]; // [lat, lng]
  zoom?: number;
  className?: string;
}

export function PropertyMap({
  properties,
  highlightedPropertyId,
  onSelectProperty,
  onBoundsChange,
  center = [20.5937, 78.9629], // Center of India
  zoom = 5,
  className = 'h-full w-full',
}: PropertyMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const googleMapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<{ [key: string]: google.maps.Marker }>({});

  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';

  // Initialize Google Maps
  useEffect(() => {
    let isMounted = true;

    async function initGoogleMap() {
      if (!mapContainerRef.current) return;

      if (!apiKey) {
        setLoadError('API_KEY_MISSING');
        return;
      }

      try {
        setOptions({
          key: apiKey,
          v: 'weekly',
        });

        const { Map } = await importLibrary('maps');
        await importLibrary('marker');

        if (!isMounted || !mapContainerRef.current) return;

        // Custom real estate styling
        const customStyles: google.maps.MapTypeStyle[] = [
          {
            featureType: 'poi',
            elementType: 'labels.text',
            stylers: [{ visibility: 'off' }],
          },
          {
            featureType: 'transit',
            elementType: 'labels.icon',
            stylers: [{ visibility: 'off' }],
          },
        ];

        const map = new Map(mapContainerRef.current, {
          center: { lat: center[0], lng: center[1] },
          zoom: zoom,
          styles: customStyles,
          mapTypeControl: true,
          mapTypeControlOptions: {
            style: google.maps.MapTypeControlStyle.HORIZONTAL_BAR,
            position: google.maps.ControlPosition.TOP_RIGHT,
          },
          streetViewControl: true,
          fullscreenControl: true,
          zoomControl: true,
        });

        googleMapRef.current = map;

        // Viewport bounds change listener
        let debounceTimer: NodeJS.Timeout;
        map.addListener('idle', () => {
          clearTimeout(debounceTimer);
          debounceTimer = setTimeout(() => {
            if (onBoundsChange) {
              const bounds = map.getBounds();
              if (bounds) {
                const ne = bounds.getNorthEast();
                const sw = bounds.getSouthWest();
                onBoundsChange({
                  north: ne.lat(),
                  south: sw.lat(),
                  east: ne.lng(),
                  west: sw.lng(),
                });
              }
            }
          }, 350);
        });

        setIsMapLoaded(true);
      } catch (err: any) {
        console.error('Google Maps initialization error:', err);
        if (isMounted) {
          setLoadError(err.message || 'Failed to load Google Maps');
        }
      }
    }

    initGoogleMap();

    return () => {
      isMounted = false;
    };
  }, [apiKey]);

  // Center pan update
  useEffect(() => {
    if (googleMapRef.current && center) {
      googleMapRef.current.panTo({ lat: center[0], lng: center[1] });
    }
  }, [center[0], center[1]]);

  // Render Google Maps Markers for properties
  useEffect(() => {
    if (!isMapLoaded || !googleMapRef.current) return;

    const map = googleMapRef.current;

    // Remove existing markers
    Object.values(markersRef.current).forEach((m) => m.setMap(null));
    markersRef.current = {};

    const validProperties = properties.filter(
      (p) => p.location && p.location.latitude && p.location.longitude
    );

    if (validProperties.length === 0) return;

    const bounds = new google.maps.LatLngBounds();

    validProperties.forEach((prop) => {
      const lat = prop.location!.hide_exact_address
        ? prop.location!.approx_latitude || prop.location!.latitude
        : prop.location!.latitude;
      const lng = prop.location!.hide_exact_address
        ? prop.location!.approx_longitude || prop.location!.longitude
        : prop.location!.longitude;

      const position = { lat, lng };
      const isRent = prop.transaction_type === 'rent';
      const priceText = formatIndianPrice(prop.price, { perMonth: isRent });

      // Custom Google Maps SVG Price Pin Marker
      const isHighlighted = prop.id === highlightedPropertyId;
      const bgColor = isHighlighted ? '#0D5C46' : '#173F35';

      const svgPin = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" width="90" height="34" viewBox="0 0 90 34">
          <rect x="2" y="2" width="86" height="26" rx="13" fill="${bgColor}" stroke="#FFFFFF" stroke-width="2.5" />
          <polygon points="45,34 40,28 50,28" fill="${bgColor}" />
          <text x="45" y="19" font-family="-apple-system, BlinkMacSystemFont, Arial, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF" text-anchor="middle">${priceText}</text>
        </svg>
      `)}`;

      const marker = new google.maps.Marker({
        position,
        map,
        title: `${prop.title} - ${priceText}`,
        icon: {
          url: svgPin,
          scaledSize: new google.maps.Size(90, 34),
          anchor: new google.maps.Point(45, 34),
        },
        animation: isHighlighted ? google.maps.Animation.BOUNCE : undefined,
      });

      marker.addListener('click', () => {
        setSelectedProperty(prop);
        if (onSelectProperty) onSelectProperty(prop);
      });

      markersRef.current[prop.id] = marker;
      bounds.extend(position);
    });

    // Auto-fit bounds if multiple properties exist
    if (validProperties.length > 1) {
      map.fitBounds(bounds, 50);
    } else if (validProperties.length === 1) {
      const single = validProperties[0];
      map.setCenter({
        lat: single.location!.latitude,
        lng: single.location!.longitude,
      });
      map.setZoom(14);
    }
  }, [properties, isMapLoaded, highlightedPropertyId]);

  return (
    <div className={`relative ${className} rounded-2xl overflow-hidden border border-stone-200 shadow-inner bg-stone-100`}>
      {/* Google Maps Container */}
      <div ref={mapContainerRef} className="w-full h-full min-h-[440px]" />

      {/* Floating Status Pill */}
      <div className="absolute top-3 left-3 z-10 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-stone-200 text-xs font-bold text-stone-800 shadow-md flex items-center gap-1.5">
        <MapPin className="w-3.5 h-3.5 text-brand-700" />
        <span>{properties.length} Properties in View</span>
      </div>

      {/* API Key Missing Notification & Setup Helper */}
      {loadError === 'API_KEY_MISSING' && (
        <div className="absolute inset-0 z-20 bg-stone-900/85 backdrop-blur-md text-white flex items-center justify-center p-6 text-center">
          <div className="max-w-md bg-white text-stone-900 p-6 rounded-3xl shadow-2xl space-y-4 border border-stone-200">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-800 flex items-center justify-center mx-auto">
              <Key className="w-6 h-6 text-brand-800" />
            </div>
            <h3 className="text-base font-black">Google Maps API Key Setup</h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              To render real Google Maps, add your key to <strong><code>.env.local</code></strong>:
            </p>
            <div className="p-3 bg-stone-100 rounded-xl font-mono text-[11px] text-stone-800 text-left select-all">
              NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=&quot;your_key_here&quot;
            </div>
            <p className="text-[11px] text-stone-500">
              Enable <strong>Maps JavaScript API</strong> and <strong>Places API</strong> in your Google Cloud Console.
            </p>
          </div>
        </div>
      )}

      {/* Selected Property Popup Card Overlay */}
      {selectedProperty && (
        <div className="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-80 z-20 bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="relative aspect-[16/9] w-full bg-stone-100">
            {selectedProperty.media?.[0]?.url ? (
              <Image
                src={selectedProperty.media[0].url}
                alt={selectedProperty.title}
                fill
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-stone-400">
                No preview image
              </div>
            )}
            <button
              onClick={() => setSelectedProperty(null)}
              className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition"
              aria-label="Close preview"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <div className="absolute bottom-2 left-2 bg-brand-900/90 text-white font-extrabold text-xs px-2.5 py-0.5 rounded-full">
              {formatIndianPrice(selectedProperty.price, {
                perMonth: selectedProperty.transaction_type === 'rent',
              })}
            </div>
          </div>

          <div className="p-3.5 space-y-1.5">
            <h4 className="font-bold text-xs text-stone-800 line-clamp-1">
              {selectedProperty.title}
            </h4>
            <div className="text-[11px] text-stone-500 truncate">
              {selectedProperty.location?.locality}, {selectedProperty.location?.city}
            </div>
            <Link
              href={`/properties/${selectedProperty.id}`}
              className="block w-full py-1.5 text-center text-xs font-bold bg-brand-800 hover:bg-brand-700 text-white rounded-lg transition mt-2"
            >
              View Full Details
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
