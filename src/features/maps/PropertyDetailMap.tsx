'use client';

import { useEffect, useRef, useState } from 'react';
import type L from 'leaflet';
import { ExternalLink, Lock, MapPin } from 'lucide-react';
import { mapAttribution, mapTileUrl } from '@/lib/config/public';
import { externalDirectionsUrl } from './mapUtils';

interface PropertyDetailMapProps {
  latitude: number;
  longitude: number;
  locality: string;
  city: string;
  hideExactAddress: boolean;
}

export function PropertyDetailMap({
  latitude,
  longitude,
  locality,
  city,
  hideExactAddress,
}: PropertyDetailMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [tileError, setTileError] = useState(false);

  useEffect(() => {
    let active = true;
    let resizeObserver: ResizeObserver | null = null;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    async function init() {
      if (!containerRef.current || mapRef.current) return;
      const leaflet = (await import('leaflet')).default;
      if (!active || !containerRef.current) return;

      const map = leaflet.map(containerRef.current, {
        center: [latitude, longitude],
        zoom: hideExactAddress ? 13 : 15,
        scrollWheelZoom: false,
      });

      const tiles = leaflet.tileLayer(mapTileUrl, {
        attribution: mapAttribution,
        maxZoom: 19,
      });
      tiles.on('tileerror', () => {
        if (active) setTileError(true);
      });
      tiles.addTo(map);

      if (hideExactAddress) {
        leaflet
          .circle([latitude, longitude], {
            radius: 800,
            color: '#173f35',
            fillColor: '#c6ddd4',
            fillOpacity: 0.35,
            weight: 2,
          })
          .addTo(map);
      } else {
        const icon = leaflet.divIcon({
          className: '',
          html: '<div style="width:18px;height:18px;border-radius:9999px;background:#173f35;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(15,23,42,0.3);"></div>',
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        });
        leaflet.marker([latitude, longitude], { icon }).addTo(map);
      }

      mapRef.current = map;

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
    };
  }, [latitude, longitude, hideExactAddress]);

  return (
    <div className="space-y-3">
      <div className="relative h-64 w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--canvas)]">
        <div ref={containerRef} className="relative z-0 h-full w-full" />
        {tileError && (
          <div className="absolute inset-x-3 bottom-3 z-[400] rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
            Map tiles unavailable. Approximate coordinates: {latitude.toFixed(2)}, {longitude.toFixed(2)}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
        <span className="flex items-center gap-1.5 font-medium">
          <MapPin size={14} className="text-[var(--action)]" />
          {locality}, {city} ({latitude.toFixed(hideExactAddress ? 2 : 4)},{' '}
          {longitude.toFixed(hideExactAddress ? 2 : 4)})
        </span>
        {hideExactAddress ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--canvas)] px-2.5 py-1 text-[11px] font-medium">
            <Lock size={12} /> Approximate area shown for privacy
          </span>
        ) : (
          <a
            href={externalDirectionsUrl(latitude, longitude)}
            target="_blank"
            rel="noopener noreferrer"
            className="ui-button ui-button-secondary !min-h-9 !px-3 text-xs"
          >
            <ExternalLink size={13} aria-hidden="true" /> Directions to vicinity
          </a>
        )}
      </div>
    </div>
  );
}
