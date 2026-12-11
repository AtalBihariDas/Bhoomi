'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Header & Navigation with Demo Persona Switcher
// ==============================================================================

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth/context';
import {
  Building2,
  PlusCircle,
  UserCheck,
  ShieldCheck,
  MapPin,
  ChevronDown,
  LayoutDashboard,
  ShieldAlert,
  LogOut,
  LogIn,
  CheckCircle2,
  Menu,
  X,
} from 'lucide-react';
import { TOP_INDIAN_CITIES } from '@/lib/data/indianCities';

export function Header() {
  const { user, signOut, switchPersona } = useAuth();
  const pathname = usePathname();
  const [isCityOpen, setIsCityOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState('All India');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navLinks = [
    { name: 'Buy', href: '/properties?type=buy' },
    { name: 'Rent', href: '/properties?type=rent' },
    { name: 'Commercial', href: '/properties?category=commercial_office' },
    { name: 'Plots', href: '/properties?category=plot_land' },
    { name: 'All Listings', href: '/properties' },
  ];

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-stone-200/80 shadow-sm">
      {/* 1. TOP DEMO PERSONA SWITCHER BAR */}
      <div className="bg-brand-900 text-stone-200 px-4 py-1.5 text-xs font-medium border-b border-brand-800">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 bg-brand-800 text-emerald-300 px-2 py-0.5 rounded text-[11px] font-semibold tracking-wide uppercase">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              Demo Persona
            </span>
            <span className="hidden sm:inline text-stone-300">
              Active User: <strong className="text-white">{user?.full_name || 'Visitor'}</strong> ({user?.role || 'Guest'})
              {user?.phone_verified ? (
                <span className="ml-1 text-emerald-400 font-semibold">• Phone Verified</span>
              ) : (
                <span className="ml-1 text-amber-300 font-semibold">• Phone Unverified</span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
            <span className="text-[11px] text-stone-400 mr-1 hidden md:inline">Switch Role:</span>
            <button
              onClick={() => switchPersona('owner')}
              className={`px-2 py-0.5 rounded text-[11px] transition ${
                user?.role === 'owner' ? 'bg-emerald-600 text-white font-bold' : 'bg-brand-800 hover:bg-brand-700 text-stone-200'
              }`}
            >
              Owner (Verified)
            </button>
            <button
              onClick={() => switchPersona('agent')}
              className={`px-2 py-0.5 rounded text-[11px] transition ${
                user?.role === 'agent' ? 'bg-emerald-600 text-white font-bold' : 'bg-brand-800 hover:bg-brand-700 text-stone-200'
              }`}
            >
              RERA Agent
            </button>
            <button
              onClick={() => switchPersona('unverified')}
              className={`px-2 py-0.5 rounded text-[11px] transition ${
                user?.role === 'registered' ? 'bg-amber-600 text-white font-bold' : 'bg-brand-800 hover:bg-brand-700 text-stone-200'
              }`}
            >
              Unverified User
            </button>
            <button
              onClick={() => switchPersona('moderator')}
              className={`px-2 py-0.5 rounded text-[11px] transition ${
                user?.role === 'moderator' ? 'bg-blue-600 text-white font-bold' : 'bg-brand-800 hover:bg-brand-700 text-stone-200'
              }`}
            >
              Moderator
            </button>
            <button
              onClick={() => switchPersona('admin')}
              className={`px-2 py-0.5 rounded text-[11px] transition ${
                user?.role === 'admin' ? 'bg-purple-600 text-white font-bold' : 'bg-brand-800 hover:bg-brand-700 text-stone-200'
              }`}
            >
              Admin
            </button>
          </div>
        </div>
      </div>

      {/* 2. MAIN HEADER BAR */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18">
          {/* Brand Logo & City Switcher */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-10 h-10 rounded-lg bg-brand-800 text-white flex items-center justify-center shadow-md group-hover:bg-brand-700 transition">
                <Building2 className="w-6 h-6 text-emerald-400" />
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-black tracking-tight text-brand-800 leading-none">
                  BHOOMI
                </span>
                <span className="text-[10px] uppercase font-semibold text-stone-500 tracking-wider">
                  India Real Estate
                </span>
              </div>
            </Link>

            {/* City Dropdown */}
            <div className="relative hidden lg:block">
              <button
                onClick={() => setIsCityOpen(!isCityOpen)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-semibold transition"
              >
                <MapPin className="w-3.5 h-3.5 text-brand-700" />
                <span>{selectedCity}</span>
                <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
              </button>

              {isCityOpen && (
                <div className="absolute left-0 mt-2 w-56 bg-white border border-stone-200 rounded-xl shadow-xl py-2 z-50">
                  <div className="px-3 py-1 text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                    Select Indian City
                  </div>
                  <button
                    onClick={() => {
                      setSelectedCity('All India');
                      setIsCityOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-brand-50 hover:text-brand-800"
                  >
                    All India (Pan-Nation)
                  </button>
                  {TOP_INDIAN_CITIES.map((city) => (
                    <Link
                      key={city.id}
                      href={`/properties?city=${encodeURIComponent(city.name)}`}
                      onClick={() => {
                        setSelectedCity(city.name);
                        setIsCityOpen(false);
                      }}
                      className="block px-3 py-1.5 text-xs text-stone-700 hover:bg-brand-50 hover:text-brand-800 font-medium"
                    >
                      {city.name} <span className="text-stone-400 text-[10px]">({city.state})</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                    isActive
                      ? 'text-brand-800 bg-brand-50 font-bold'
                      : 'text-stone-600 hover:text-brand-800 hover:bg-stone-50'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-3">
            {/* Post Property Button */}
            <Link
              href="/list-property"
              className="inline-flex items-center gap-1.5 bg-brand-800 hover:bg-brand-700 text-white px-4 py-2 rounded-lg text-xs font-bold tracking-wide shadow-sm hover:shadow transition transform active:scale-95"
            >
              <PlusCircle className="w-4 h-4 text-emerald-400" />
              <span>Post Property</span>
              <span className="bg-amber-400 text-brand-950 text-[10px] px-1.5 py-0.2 rounded font-black uppercase ml-0.5">
                FREE
              </span>
            </Link>

            {/* Profile Avatar / Menu */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center gap-2 p-1.5 rounded-full hover:bg-stone-100 transition border border-stone-200"
                >
                  <div className="w-8 h-8 rounded-full bg-brand-700 text-white flex items-center justify-center font-bold text-xs shadow-inner">
                    {user.full_name.substring(0, 2).toUpperCase()}
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-stone-500 mr-1" />
                </button>

                {isProfileOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white border border-stone-200 rounded-xl shadow-xl py-2 z-50 divide-y divide-stone-100">
                    <div className="px-4 py-3">
                      <div className="font-bold text-sm text-stone-800 truncate">{user.full_name}</div>
                      <div className="text-xs text-stone-500 truncate">{user.email}</div>
                      <div className="mt-2 flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 bg-stone-100 text-stone-700 px-2 py-0.5 rounded text-[11px] font-semibold uppercase">
                          {user.role}
                        </span>
                        {user.phone_verified ? (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-emerald-700 font-medium">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            Phone Verified
                          </span>
                        ) : (
                          <Link
                            href="/auth/verify-phone"
                            onClick={() => setIsProfileOpen(false)}
                            className="text-[11px] text-amber-600 font-bold underline"
                          >
                            Verify Phone
                          </Link>
                        )}
                      </div>
                    </div>

                    <div className="py-1">
                      <Link
                        href="/dashboard"
                        onClick={() => setIsProfileOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-brand-50 hover:text-brand-800"
                      >
                        <LayoutDashboard className="w-4 h-4 text-brand-700" />
                        Lister Dashboard & Leads
                      </Link>

                      {(user.role === 'admin' || user.role === 'moderator') && (
                        <Link
                          href="/admin"
                          onClick={() => setIsProfileOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-50"
                        >
                          <ShieldAlert className="w-4 h-4 text-purple-600" />
                          Admin & Review Queue
                        </Link>
                      )}

                      <Link
                        href="/auth/verify-phone"
                        onClick={() => setIsProfileOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-brand-50"
                      >
                        <UserCheck className="w-4 h-4 text-stone-500" />
                        Phone Verification Center
                      </Link>
                    </div>

                    <div className="py-1">
                      <button
                        onClick={() => {
                          signOut();
                          setIsProfileOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 text-xs font-bold text-stone-700 hover:bg-stone-50 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </Link>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-stone-600 hover:bg-stone-100"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden py-3 border-t border-stone-200 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-md text-sm font-semibold text-stone-700 hover:bg-brand-50 hover:text-brand-800"
              >
                {link.name}
              </Link>
            ))}
            <Link
              href="/dashboard"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-sm font-semibold text-brand-800 hover:bg-brand-50"
            >
              My Dashboard
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
