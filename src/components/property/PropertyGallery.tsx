'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Property Media Gallery with Lightbox
// ==============================================================================

import React, { useState } from 'react';
import Image from 'next/image';
import { Dialog } from '@/components/ui/Dialog';
import { PropertyMedia } from '@/types';
import { ChevronLeft, ChevronRight, Maximize2, Image as ImageIcon } from 'lucide-react';

interface PropertyGalleryProps {
  media: PropertyMedia[];
  title: string;
}

export function PropertyGallery({ media, title }: PropertyGalleryProps) {
  const images = media.filter((m) => m.media_type === 'image');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  if (images.length === 0) {
    return (
      <div className="relative aspect-[16/9] w-full rounded-2xl bg-stone-100 flex items-center justify-center text-slate-600">
        <ImageIcon className="w-12 h-12" />
        <span className="ml-2 font-medium">No media uploaded</span>
      </div>
    );
  }

  const activeImage = images[selectedIndex] || images[0];

  return (
    <div className="space-y-3">
      {/* Main Image Display */}
      <div className="relative aspect-[16/9] sm:aspect-[21/9] w-full rounded-2xl overflow-hidden shadow-md group bg-[var(--powder)]">
        <Image
          src={activeImage.url} unoptimized={activeImage.url.startsWith('/api/property-images/')}
          alt={activeImage.caption || title}
          fill
          priority
          sizes="(max-width: 1200px) 100vw, 1200px"
          className="object-cover group-hover:scale-102 transition duration-500"
        />

        {/* Caption */}
        {activeImage.caption && (
          <div className="absolute bottom-4 left-4 bg-white text-[var(--action)] text-xs px-3 py-1.5 rounded-lg font-medium">
            {activeImage.caption}
          </div>
        )}

        {/* Controls */}
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <button
            onClick={() => setIsLightboxOpen(true)}
            className="grid min-h-11 min-w-11 place-items-center rounded-xl bg-white text-[var(--action)] transition backdrop-blur-md"
            aria-label="Open Fullscreen Lightbox"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* Previous / Next Arrows */}
        {images.length > 1 && (
          <>
            <button
              onClick={() => setSelectedIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1))}
              className="absolute left-4 top-1/2 -translate-y-1/2 grid min-h-11 min-w-11 place-items-center rounded-xl bg-white text-[var(--action)] transition backdrop-blur-md"
              aria-label="Previous photo"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => setSelectedIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0))}
              className="absolute right-4 top-1/2 -translate-y-1/2 grid min-h-11 min-w-11 place-items-center rounded-xl bg-white text-[var(--action)] transition backdrop-blur-md"
              aria-label="Next photo"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnails Strip */}
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((img, idx) => (
            <button
              key={img.id || idx}
              onClick={() => setSelectedIndex(idx)}
              aria-pressed={selectedIndex === idx}
              className={`relative w-20 sm:w-24 aspect-[16/10] rounded-xl overflow-hidden shrink-0 border-2 transition ${
                selectedIndex === idx ? 'border-brand-700 ring-2 ring-brand-700/20' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <Image src={img.url} unoptimized={img.url.startsWith('/api/property-images/')} alt={img.caption || `Photo ${idx + 1}`} fill sizes="(min-width: 640px) 96px, 80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      {isLightboxOpen && (
        <Dialog title="Property photo" variant="dialog" className="max-w-5xl pt-14" onClose={() => setIsLightboxOpen(false)}>
          <div className="relative max-h-[72dvh] w-full aspect-[16/10]">
            <Image
              src={activeImage.url} unoptimized={activeImage.url.startsWith('/api/property-images/')}
              alt={activeImage.caption || title}
              fill
              sizes="(min-width: 1024px) 960px, 95vw"
              className="object-contain"
            />
          </div>
        </Dialog>
      )}
    </div>
  );
}
