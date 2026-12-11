'use client';

import { useEffect, useRef, useState } from 'react';
import type L from 'leaflet';
import { LocateFixed, Search } from 'lucide-react';
import { mapAttribution, mapTileUrl } from '@/lib/config/public';
import { TOP_INDIAN_CITIES } from '@/lib/data/indianCities';
import { Button, Input, Select } from '@/components/ui/primitives';

interface LocationPickerProps {
  latitude: number;
  longitude: number;
  city?: string;
  onChange: (lat: number, lng: number) => void;
}

export function LocationPicker({
  latitude,
  longitude,
  city = 'Mumbai',
  onChange,
}: LocationPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    let resizeObserver: ResizeObserver | null = null;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    async function init() {
      if (!containerRef.current || mapRef.current) return;
      const leaflet = (await import('leaflet')).default;
      if (!active || !containerRef.current) return;

      const startLat = Number.isFinite(latitude) ? latitude : 19.076;
      const startLng = Number.isFinite(longitude) ? longitude : 72.8777;

      const map = leaflet.map(containerRef.current, {
        center: [startLat, startLng],
        zoom: 13,
      });

      leaflet
        .tileLayer(mapTileUrl, {
          attribution: mapAttribution,
          maxZoom: 19,
        })
        .addTo(map);

      const icon = leaflet.divIcon({
        className: '',
        html: '<div style="width:22px;height:22px;border-radius:9999px;background:#173f35;border:3px solid #ffffff;box-shadow:0 2px 10px rgba(15,23,42,0.35);cursor:grab;"></div>',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });

      const marker = leaflet.marker([startLat, startLng], { draggable: true, icon }).addTo(map);
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onChangeRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });

      map.on('click', (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        onChangeRef.current(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      });

      mapRef.current = map;
      markerRef.current = marker;

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          map.invalidateSize({ animate: false });
        });
        resizeObserver.observe(containerRef.current);
      }
      resizeTimer = setTimeout(() => map.invalidateSize({ animate: false }), 100);
    }

    void init();

    return () => {
      active = false;
      clearTimeout(resizeTimer);
      resizeObserver?.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markerRef.current = null;
    };
    // Initialize picker once; external coordinate updates sync in the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
    markerRef.current.setLatLng([latitude, longitude]);
    mapRef.current.panTo([latitude, longitude]);
  }, [latitude, longitude]);

  function handleUseMyLocation() {
    setNotice('');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setNotice('Geolocation is unavailable in this browser. Place the pin or enter coordinates manually.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        onChange(lat, lng);
      },
      () => {
        setNotice('Location permission denied. Click the map or enter coordinates manually.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  async function handleGeocodeSearch() {
    if (!searchQuery.trim() || searching) return;
    setSearching(true);
    setNotice('');
    try {
      const response = await fetch('/api/geocode', {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body:JSON.stringify({ query: `${searchQuery.trim()}, ${city}` }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (!result.data) {
        setNotice('No matching locality. Click the map or enter coordinates manually.');
        return;
      }
      onChange(result.data.lat, result.data.lng);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not locate that locality. Place the pin manually.');
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto] items-end">
        <Input
          label="Find locality on map (optional)"
          placeholder={`e.g. Indiranagar, ${city}`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Button
          type="button"
          variant="secondary"
          disabled={searching || searchQuery.trim().length < 3}
          onClick={() => void handleGeocodeSearch()}
        >
          <Search size={15} aria-hidden="true" /> {searching ? 'Locating…' : 'Find'}
        </Button>
        <Button type="button" variant="secondary" onClick={handleUseMyLocation}>
          <LocateFixed size={15} aria-hidden="true" /> My Location
        </Button>
      </div>

      <Select
        label="Jump to major city"
        value=""
        onChange={(e) => {
          const picked = TOP_INDIAN_CITIES.find((c) => c.name === e.target.value);
          if (picked) onChange(picked.lat, picked.lng);
        }}
      >
        <option value="">Select a city to center map…</option>
        {TOP_INDIAN_CITIES.map((c) => (
          <option key={c.id} value={c.name}>
            {c.name}, {c.state}
          </option>
        ))}
      </Select>

      {notice && <p role="status" className="text-xs text-amber-800">{notice}</p>}

      <div className="h-64 w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--canvas)]">
        <div ref={containerRef} className="relative z-0 h-full w-full" />
      </div>
      <p className="text-xs text-[var(--muted)]">
        Click anywhere on the map or drag the pin to set the property location.
      </p>
    </div>
  );
}
