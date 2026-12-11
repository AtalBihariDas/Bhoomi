'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type L from 'leaflet';
import { LocateFixed, MapPin, RefreshCw, Search, X } from 'lucide-react';
import { mapAttribution, mapTileUrl } from '@/lib/config/public';
import { formatIndianPrice } from '@/lib/formatters';
import type { Property } from '@/types';
import { clusterPropertiesByGrid, formatMarkerPrice, mapViewportBounds } from './mapUtils';

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

interface PropertyMapProps {
  properties: Property[];
  highlightedPropertyId: string | null;
  onSelectProperty?: (property: Property) => void;
  onBoundsChange?: (bounds: MapBounds) => void;
  nearby: { coordinates: [number, number]; radius: number } | null;
  onNearbyChange?: (nearby: { coordinates: [number, number]; radius: number } | null) => void;
  viewport: React.MutableRefObject<{ center: [number, number]; zoom: number } | null>;
  center?: [number, number];
  zoom?: number;
  className?: string;
}

export function PropertyMap({
  properties,
  highlightedPropertyId,
  onSelectProperty,
  onBoundsChange,
  nearby,
  onNearbyChange,
  viewport,
  center = [20.5937, 78.9629],
  zoom = 5,
  className = 'h-full w-full',
}: PropertyMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const leafletRef = useRef<typeof L | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const hasFittedInitialRef = useRef(false);
  const onSelectRef = useRef(onSelectProperty);
  useEffect(() => {
    onSelectRef.current = onSelectProperty;
  }, [onSelectProperty]);

  const [mapReady, setMapReady] = useState(false);
  const [currentZoom, setCurrentZoom] = useState(zoom);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedProperty = properties.find((item) => item.id === selectedId);
  const [pendingBounds, setPendingBounds] = useState<MapBounds | null>(null);
  const [tileError, setTileError] = useState(false);
  const userLocation = nearby?.coordinates;
  const radiusKm = nearby?.radius ?? 0;
  const [locationNotice, setLocationNotice] = useState('');
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const touchStartYRef = useRef<number | null>(null);

  // Initialize Leaflet map client-side
  useEffect(() => {
    let active = true;
    let resizeObserver: ResizeObserver | null = null;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    async function init() {
      if (!containerRef.current || mapRef.current) return;
      const leaflet = (await import('leaflet')).default;
      if (!active || !containerRef.current) return;

      leafletRef.current = leaflet;
      const previousViewport = viewport.current;
      const map = leaflet.map(containerRef.current, {
        center: previousViewport?.center ?? center,
        zoom: previousViewport?.zoom ?? zoom,
        zoomControl: false,
        scrollWheelZoom: Boolean(onNearbyChange),
      });

      leaflet.control.zoom({ position: 'bottomleft' }).addTo(map);
      hasFittedInitialRef.current = Boolean(previousViewport);
      setCurrentZoom(map.getZoom());

      const tiles = leaflet.tileLayer(mapTileUrl, {
        attribution: mapAttribution,
        maxZoom: 19,
      });
      tiles.on('tileerror', () => {
        if (active) setTileError(true);
      });
      tiles.on('tileload', () => {
        if (active) setTileError(false);
      });
      tiles.addTo(map);

      const group = leaflet.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;
      setMapReady(true);

      map.on('zoomend', () => {
        if (!active) return;
        setCurrentZoom(map.getZoom());
      });

      map.on('moveend', () => {
        if (!active) return;
        const position = map.getCenter();
        viewport.current = { center: [position.lat, position.lng], zoom: map.getZoom() };
        if (onBoundsChange) setPendingBounds(mapViewportBounds(map.getBounds()));
      });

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
      layerGroupRef.current = null;
    };
    // Initialize map once per mount; do not reset user pan/zoom on prop changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-fit initial bounds only once when properties first arrive
  useEffect(() => {
    const map = mapRef.current;
    const leaflet = leafletRef.current;
    if (!map || !leaflet || hasFittedInitialRef.current) return;

    const coords = properties
      .map((p) =>
        typeof p.location?.latitude === 'number' && typeof p.location?.longitude === 'number'
          ? ([p.location.latitude, p.location.longitude] as [number, number])
          : null
      )
      .filter((c): c is [number, number] => c !== null);

    if (coords.length === 1) {
      map.setView(coords[0], 13, { animate: false });
      hasFittedInitialRef.current = true;
    } else if (coords.length > 1) {
      map.fitBounds(leaflet.latLngBounds(coords), { padding: [40, 40], maxZoom: 14, animate: false });
      hasFittedInitialRef.current = true;
    }
  }, [mapReady, properties]);

  // Render price markers & clusters
  useEffect(() => {
    const map = mapRef.current;
    const leaflet = leafletRef.current;
    const group = layerGroupRef.current;
    if (!map || !leaflet || !group) return;

    group.clearLayers();
    const clusters = clusterPropertiesByGrid(properties, currentZoom);

    function select(property: Property) {
      setSelectedId(property.id);
      setSheetExpanded(false);
      onSelectRef.current?.(property);
    }

    for (const cluster of clusters) {
      if (cluster.properties.length === 1) {
        const prop = cluster.properties[0];
        const isHighlighted = prop.id === highlightedPropertyId || prop.id === selectedProperty?.id;
        const label = formatMarkerPrice(prop.price);
        const icon = leaflet.divIcon({
          className: '',
          html: `<div style="display:inline-flex;align-items:center;justify-content:center;padding:4px 10px;border-radius:9999px;font-size:12px;font-weight:700;white-space:nowrap;border:1px solid ${
            isHighlighted ? '#14532d' : '#cbd5e1'
          };background:${isHighlighted ? '#173f35' : '#ffffff'};color:${
            isHighlighted ? '#ffffff' : '#0f172a'
          };box-shadow:0 2px 8px rgba(15,23,42,0.16);">${label}</div>`,
          iconSize: [72, 28],
          iconAnchor: [36, 14],
        });
        const marker = leaflet.marker([cluster.latitude, cluster.longitude], { icon, title: prop.title, alt: prop.title });
        marker.on('click', () => select(prop));
        marker.addTo(group);
      } else {
        const count = cluster.properties.length;
        const icon = leaflet.divIcon({
          className: '',
          html: `<div style="display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;font-size:12px;font-weight:800;border:2px solid #ffffff;background:#173f35;color:#ffffff;box-shadow:0 2px 10px rgba(15,23,42,0.22);">${count}</div>`,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        });
        const marker = leaflet.marker([cluster.latitude, cluster.longitude], { icon, title: `${count} properties`, alt: `${count} properties` });
        marker.on('click', () => {
          if (map.getZoom() < 14) {
            map.setView([cluster.latitude, cluster.longitude], Math.min(16, map.getZoom() + 3));
            return;
          }
          const choices = document.createElement('div');
          choices.className = 'max-h-40 overflow-auto';
          for (const property of cluster.properties) {
            const choice = document.createElement('button');
            choice.type = 'button';
            choice.className = 'block p-2 text-left font-semibold hover:underline';
            choice.textContent = `${property.title} · ${formatMarkerPrice(property.price)}`;
            choice.onclick = () => { map.closePopup(); select(property); };
            choices.append(choice);
          }
          map.openPopup(choices, [cluster.latitude, cluster.longitude]);
        });
        marker.addTo(group);
      }
    }
  }, [mapReady, properties, currentZoom, highlightedPropertyId, selectedProperty?.id]);

  // Draw radius circle around user location
  useEffect(() => {
    const map = mapRef.current;
    const leaflet = leafletRef.current;
    if (!map || !leaflet) return;

    if (radiusCircleRef.current) {
      radiusCircleRef.current.remove();
      radiusCircleRef.current = null;
    }

    if (userLocation && radiusKm > 0) {
      radiusCircleRef.current = leaflet
        .circle(userLocation, {
          radius: radiusKm * 1000,
          color: '#173f35',
          fillColor: '#c6ddd4',
          fillOpacity: 0.2,
          weight: 1.5,
        })
        .addTo(map);
    }
  }, [mapReady, userLocation, radiusKm]);

  function handleLocateMe() {
    setLocationNotice('');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationNotice('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [Number(pos.coords.latitude.toFixed(2)), Number(pos.coords.longitude.toFixed(2))];
        hasFittedInitialRef.current = true;
        onNearbyChange?.({ coordinates: coords, radius: radiusKm || 5 });
        mapRef.current?.setView(coords, 13);
      },
      () => {
        setLocationNotice('Location permission denied. You can still pan or search manually.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--canvas)] ${className}`}>
      <div ref={containerRef} className="relative z-0 h-full w-full" />

      {/* Top Map Controls */}
      {(onNearbyChange || onBoundsChange) && <div className="pointer-events-none absolute inset-x-3 top-3 z-[400] flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLocateMe}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-white px-3 text-xs font-semibold text-[var(--heading)] shadow-sm hover:bg-[var(--sage)]"
          >
            <LocateFixed size={14} aria-hidden="true" />
            <span>Near Me</span>
          </button>

          {userLocation && (
            <select
              aria-label="Search radius"
              value={radiusKm}
              onChange={(e) => {
                const radius = Number(e.target.value);
                onNearbyChange?.(radius ? { coordinates: userLocation, radius } : null);
              }}
              className="min-h-9 rounded-xl border border-[var(--border)] bg-white px-2.5 text-xs font-semibold text-[var(--heading)] shadow-sm"
            >
              <option value={0}>Any radius</option>
              <option value={2}>Within 2 km</option>
              <option value={5}>Within 5 km</option>
              <option value={10}>Within 10 km</option>
              <option value={25}>Within 25 km</option>
            </select>
          )}
        </div>

        {pendingBounds && onBoundsChange && (
          <button
            type="button"
            onClick={() => {
              onBoundsChange(pendingBounds);
              setPendingBounds(null);
            }}
            className="pointer-events-auto inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[var(--action)] px-3.5 text-xs font-semibold text-white shadow-md hover:opacity-95"
          >
            <Search size={14} aria-hidden="true" />
            <span>Search This Area</span>
          </button>
        )}
      </div>}

      {/* Notices (Location Denied / Tile Failure) */}
      {(locationNotice || tileError) && (
        <div className="absolute inset-x-3 bottom-7 z-[400] rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 shadow-sm">
          {locationNotice || 'Map tiles are temporarily slow or unavailable. Property pins and list search still work.'}
        </div>
      )}

      {/* Desktop Preview Card */}
      {selectedProperty && (
        <div className="absolute bottom-7 left-12 z-[450] hidden w-80 overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-[var(--shadow-raised)] md:block">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            aria-label="Close property preview"
            className="absolute right-2 top-2 z-10 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-[var(--heading)] shadow"
          >
            <X size={14} />
          </button>
          <div className="relative h-32 w-full bg-[var(--canvas)]">
            <Image
              src={
                selectedProperty.media?.[0]?.url ||
                '/images/home-exterior.jpg'
              }
              unoptimized={(selectedProperty.media?.[0]?.url ?? '').startsWith('/api/property-images/')}
              alt={selectedProperty.title}
              fill
              className="object-cover"
            />
          </div>
          <div className="space-y-1.5 p-3">
            <p className="text-base font-bold text-[var(--heading)]">
              {formatIndianPrice(selectedProperty.price, {
                perMonth:
                  selectedProperty.transaction_type === 'rent' ||
                  selectedProperty.transaction_type === 'lease' ||
                  selectedProperty.transaction_type === 'pg',
              })}
            </p>
            <p className="truncate text-sm font-semibold text-[var(--heading)]">{selectedProperty.title}</p>
            <p className="flex items-center gap-1 truncate text-xs text-[var(--muted)]">
              <MapPin size={12} />
              {selectedProperty.location?.locality}, {selectedProperty.location?.city}
            </p>
            <Link
              href={`/properties/${selectedProperty.id}`}
              className="ui-button ui-button-primary mt-2 !min-h-9 w-full justify-center text-xs"
            >
              View Property
            </Link>
          </div>
        </div>
      )}

      {/* Mobile Draggable Property Preview Bottom Sheet */}
      {selectedProperty && (
        <div
          onTouchStart={(e) => {
            touchStartYRef.current = e.touches[0]?.clientY ?? null;
          }}
          onTouchEnd={(e) => {
            const start = touchStartYRef.current;
            const end = e.changedTouches[0]?.clientY;
            touchStartYRef.current = null;
            if (start !== null && end !== undefined) {
              if (end - start > 50) {
                if (sheetExpanded) setSheetExpanded(false);
                else setSelectedId(null);
              } else if (start - end > 40) {
                setSheetExpanded(true);
              }
            }
          }}
          className="absolute inset-x-2 bottom-7 z-[450] rounded-2xl border border-[var(--border)] bg-white p-3 shadow-[var(--shadow-raised)] md:hidden"
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              aria-label="Toggle preview height"
              onClick={() => setSheetExpanded((v) => !v)}
              className="mx-auto h-1.5 w-10 rounded-full bg-slate-300"
            />
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="Dismiss property preview"
              className="rounded-lg p-1 text-[var(--muted)]"
            >
              <X size={15} />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-[var(--canvas)]">
              <Image
                src={selectedProperty.media?.[0]?.url || '/images/home-exterior.jpg'}
                unoptimized={(selectedProperty.media?.[0]?.url ?? '').startsWith('/api/property-images/')}
                alt={selectedProperty.title}
                fill
                className="object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[var(--heading)]">
                {formatIndianPrice(selectedProperty.price, {
                  perMonth:
                    selectedProperty.transaction_type === 'rent' ||
                    selectedProperty.transaction_type === 'lease' ||
                    selectedProperty.transaction_type === 'pg',
                })}
              </p>
              <p className="truncate text-xs font-semibold text-[var(--heading)]">{selectedProperty.title}</p>
              <p className="truncate text-[11px] text-[var(--muted)]">
                {selectedProperty.location?.locality}, {selectedProperty.location?.city}
              </p>
            </div>
            <Link
              href={`/properties/${selectedProperty.id}`}
              className="ui-button ui-button-primary !min-h-9 shrink-0 !px-3 text-xs"
            >
              Open
            </Link>
          </div>
          {sheetExpanded && (
            <p className="mt-2 line-clamp-2 border-t border-[var(--border)] pt-2 text-xs text-[var(--muted)]">
              {selectedProperty.description}
            </p>
          )}
        </div>
      )}

      {properties.length === 0 && (
        <div className="pointer-events-none absolute bottom-4 right-4 z-[400] hidden items-center gap-1.5 rounded-xl border border-[var(--border)] bg-white/95 px-3 py-1.5 text-xs text-[var(--muted)] shadow-sm sm:flex">
          <RefreshCw size={12} aria-hidden="true" />
          <span>Pan or adjust filters to discover properties</span>
        </div>
      )}
    </div>
  );
}
