'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Google Maps Interactive Location Pinning & Address Search
// ==============================================================================

import React, { useEffect, useRef, useState } from 'react';
import { setOptions, importLibrary } from '@googlemaps/js-api-loader';
import { MapPin, Key } from 'lucide-react';

interface GoogleLocationPickerProps {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lng: number) => void;
  city?: string;
}

export function GoogleLocationPicker({
  latitude,
  longitude,
  onChange,
  city = 'Mumbai',
}: GoogleLocationPickerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const googleMapRef = useRef<google.maps.Map | null>(null);

  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';

  useEffect(() => {
    let isMounted = true;

    async function initPicker() {
      if (!mapRef.current) return;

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

        if (!isMounted || !mapRef.current) return;

        const centerPos = { lat: latitude || 19.076, lng: longitude || 72.8777 };

        const map = new Map(mapRef.current, {
          center: centerPos,
          zoom: 14,
          mapTypeControl: false,
          streetViewControl: false,
        });

        const marker = new google.maps.Marker({
          position: centerPos,
          map,
          draggable: true,
          title: 'Drag me to exact property location',
          animation: google.maps.Animation.DROP,
        });

        // Drag end updates coordinates
        marker.addListener('dragend', () => {
          const pos = marker.getPosition();
          if (pos) {
            onChange(Number(pos.lat().toFixed(6)), Number(pos.lng().toFixed(6)));
          }
        });

        // Click map to reposition marker
        map.addListener('click', (e: google.maps.MapMouseEvent) => {
          if (e.latLng) {
            marker.setPosition(e.latLng);
            onChange(Number(e.latLng.lat().toFixed(6)), Number(e.latLng.lng().toFixed(6)));
          }
        });

        googleMapRef.current = map;
        markerRef.current = marker;
        setIsLoaded(true);
      } catch (err: any) {
        console.error('Failed to initialize Google Maps Location Picker:', err);
        if (isMounted) setLoadError(err.message || 'Map load error');
      }
    }

    initPicker();

    return () => {
      isMounted = false;
    };
  }, [apiKey]);

  // Update map when external lat/long changes
  useEffect(() => {
    if (googleMapRef.current && markerRef.current) {
      const pos = { lat: latitude, lng: longitude };
      markerRef.current.setPosition(pos);
      googleMapRef.current.panTo(pos);
    }
  }, [latitude, longitude]);

  return (
    <div className="space-y-3">
      <div className="relative w-full h-72 sm:h-80 rounded-2xl overflow-hidden border border-stone-200 bg-stone-100 shadow-inner">
        <div ref={mapRef} className="w-full h-full" />

        {/* Floating Instruction Banner */}
        <div className="absolute top-3 left-3 right-3 sm:right-auto z-10 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 shadow-sm flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-brand-700 shrink-0" />
          <span>Click on map or drag pin to pinpoint property location</span>
        </div>

        {/* API Key Missing Notification */}
        {loadError === 'API_KEY_MISSING' && (
          <div className="absolute inset-0 z-20 bg-stone-900/80 backdrop-blur-sm text-white flex items-center justify-center p-6 text-center">
            <div className="max-w-sm space-y-2">
              <Key className="w-8 h-8 text-amber-400 mx-auto" />
              <div className="font-bold text-sm">Google Maps API Key Not Set</div>
              <p className="text-xs text-stone-300">
                You can specify latitude &amp; longitude manually below, or add your Google Maps API Key to <code>.env.local</code>.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] text-stone-500 font-mono bg-stone-50 px-3 py-2 rounded-xl border border-stone-100">
        <span>Selected Coordinates:</span>
        <span className="font-bold text-stone-800">
          Lat: {latitude.toFixed(6)}, Lng: {longitude.toFixed(6)}
        </span>
      </div>
    </div>
  );
}
