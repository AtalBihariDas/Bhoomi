// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Footer Component
// ==============================================================================

import React from 'react';
import Link from 'next/link';
import { Building2, ShieldCheck, Mail, Phone, MapPin, Heart } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-brand-950 text-stone-300 pt-16 pb-12 border-t border-brand-900 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-brand-900/60">
          {/* Column 1: Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold">
                <Building2 className="w-5 h-5 text-white" />
              </div>
              <span className="text-2xl font-black text-white tracking-tight">BHOOMI</span>
            </div>
            <p className="text-stone-400 text-sm leading-relaxed max-w-sm">
              India&apos;s verified real estate marketplace. Discover, buy, rent, and list residential and commercial
              properties across top Indian metropolises, tier-2 growth hubs, and new developments with PostGIS spatial precision.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold bg-brand-900/50 py-2 px-3 rounded-lg border border-brand-800/80 w-fit">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Strict RERA Compliance &amp; Mandatory Phone Verification</span>
            </div>
          </div>

          {/* Column 2: Popular Cities */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Explore Top Cities
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/properties?city=Mumbai" className="hover:text-emerald-400 transition">
                  Properties in Mumbai
                </Link>
              </li>
              <li>
                <Link href="/properties?city=Bengaluru" className="hover:text-emerald-400 transition">
                  Properties in Bengaluru
                </Link>
              </li>
              <li>
                <Link href="/properties?city=Delhi NCR" className="hover:text-emerald-400 transition">
                  Properties in Delhi NCR &amp; Gurugram
                </Link>
              </li>
              <li>
                <Link href="/properties?city=Hyderabad" className="hover:text-emerald-400 transition">
                  Properties in Hyderabad
                </Link>
              </li>
              <li>
                <Link href="/properties?city=Pune" className="hover:text-emerald-400 transition">
                  Properties in Pune
                </Link>
              </li>
              <li>
                <Link href="/properties?city=Chennai" className="hover:text-emerald-400 transition">
                  Properties in Chennai
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Property Types */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Market Segments
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/properties?type=buy&category=apartment" className="hover:text-emerald-400 transition">
                  Flats &amp; Apartments for Sale
                </Link>
              </li>
              <li>
                <Link href="/properties?type=buy&category=villa" className="hover:text-emerald-400 transition">
                  Luxury Independent Villas
                </Link>
              </li>
              <li>
                <Link href="/properties?type=rent" className="hover:text-emerald-400 transition">
                  Rental Residences
                </Link>
              </li>
              <li>
                <Link href="/properties?category=commercial_office" className="hover:text-emerald-400 transition">
                  Commercial IT Offices
                </Link>
              </li>
              <li>
                <Link href="/properties?category=plot_land" className="hover:text-emerald-400 transition">
                  Residential Land &amp; Plots
                </Link>
              </li>
              <li>
                <Link href="/list-property" className="text-amber-400 font-bold hover:text-amber-300 transition">
                  Post Free Property Ad
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Platform & Support */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Trust &amp; Governance
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/dashboard" className="hover:text-emerald-400 transition">
                  Lister Dashboard
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-emerald-400 transition">
                  Moderator Review Desk
                </Link>
              </li>
              <li>
                <Link href="/auth/verify-phone" className="hover:text-emerald-400 transition">
                  OTP Verification Portal
                </Link>
              </li>
              <li>
                <span className="text-stone-400">RERA Act, 2016 Guidelines</span>
              </li>
              <li>
                <span className="text-stone-400">Anti-Fraud &amp; Zero Spam Policy</span>
              </li>
              <li>
                <span className="text-stone-400">Privacy &amp; DPDP Policy</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Legal Disclaimer & RERA Statement */}
        <div className="pt-8 space-y-4 text-[11px] text-stone-500 leading-relaxed">
          <p>
            <strong>Disclaimer:</strong> Bhoomi Real Estate Marketplace is an interactive technology platform connecting buyers, tenants, owners, builders, and RERA-licensed agents across India. While we enforce mandatory phone verification and moderation review before publication, users are encouraged to independently verify property titles, encumbrances, and municipal sanction plans before entering into any financial transaction.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-brand-900/60">
            <div>
              &copy; {new Date().getFullYear()} Bhoomi Technologies India Pvt. Ltd. All rights reserved.
            </div>
            <div className="flex items-center gap-1 text-stone-400">
              Crafted with <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 inline" /> for Indian Real Estate
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
