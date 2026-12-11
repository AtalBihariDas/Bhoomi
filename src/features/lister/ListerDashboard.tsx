'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Lister Dashboard: Listings, Version History, Leads & Phone Verification
// ==============================================================================

import { EditListing } from './EditListing';
import { Segmented, Status } from '@/components/ui/primitives';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth/context';
import { Property, Inquiry, PropertyVersion, ListingStatus } from '@/types';
import { PropertyCard } from '@/components/property/PropertyCard';
import {
  formatIndianPrice,
  formatIndianDate,
} from '@/lib/formatters';
import {
  LayoutDashboard,
  Building2,
  Inbox,
  History,
  ShieldCheck,
  PlusCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  Eye,
  Edit,
  Phone,
  Mail,
  Calendar,
  Lock,
  PauseCircle,
  PlayCircle,
  CheckCheck,
} from 'lucide-react';

export default function ListerDashboard() {
  const { user } = useAuth();
  const [editing,setEditing] = useState<Property | null>(null);
  const [activeTab, setActiveTab] = useState<'listings' | 'inquiries' | 'versions' | 'verification'>('listings');
  const [statusFilter, setStatusFilter] = useState<ListingStatus | 'all'>('all');

  const [myProperties, setMyProperties] = useState<Property[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [selectedPropertyVersions, setSelectedPropertyVersions] = useState<PropertyVersion[]>([]);
  const [selectedPropertyForVersions, setSelectedPropertyForVersions] = useState<Property | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadListerData() {
      if (!user) return;
      setIsLoading(true);

      try {
        // Fetch properties
        const propRes = await fetch('/api/properties/mine');
        const propData = await propRes.json();
        if (propData.success) {
          setMyProperties(propData.data);
        }

        // Fetch Inquiries
        const inqRes = await fetch('/api/inquiries');
        const inqData = await inqRes.json();
        if (inqData.success) {
          setInquiries(inqData.data);
        }
      } catch (err) {
        console.error('Failed to load dashboard records:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadListerData();
  }, [user]);

  // Load versions for a specific property
  const handleViewVersions = async (prop: Property) => {
    setSelectedPropertyForVersions(prop);
    setActiveTab('versions');
    try {
      const res = await fetch(`/api/properties/${prop.id}?includeVersions=true`);
      const data = await res.json();
      if (data.success && data.versions) {
        setSelectedPropertyVersions(data.versions);
      }
    } catch (err) {
      console.error('Failed to load versions:', err);
    }
  };

  // Change listing status (Pause / Mark Sold)
  const handleUpdateStatus = async (propId: string, newStatus: ListingStatus) => {
    if (!user) return;
    try {
      const res = await fetch(`/api/properties/${propId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: newStatus,
          change_reason: `Status updated to ${newStatus} by lister`,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setMyProperties((prev) =>
          prev.map((p) => (p.id === propId ? { ...p, status: newStatus } : p))
        );
      }
    } catch (err) {
      alert('Failed to update property status.');
    }
  };

  const filteredProperties =
    statusFilter === 'all'
      ? myProperties
      : myProperties.filter((p) => p.status === statusFilter);

  return (
    <div className="page-shell py-8 space-y-8">
      {editing && <EditListing property={editing} onClose={() => setEditing(null)} onSaved={(updated) => {
        setMyProperties((items) => items.map((item) => item.id === updated.id ? updated : item));
        setEditing(null);
      }} />}
      {/* 1. DASHBOARD PROFILE BANNER */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 shrink-0 rounded-2xl bg-[var(--mint)] text-[var(--action)] flex items-center justify-center font-semibold text-2xl shadow-md">
            {user?.full_name?.substring(0, 2).toUpperCase() || 'US'}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-semibold text-stone-900">
                {user?.full_name || 'Lister Account'}
              </h1>
              <Status tone="info">{user?.role || 'Owner'}</Status>
            </div>
            <div className="text-xs text-stone-500 mt-1 flex flex-wrap items-center gap-3">
              <span className="break-all">{user?.email}</span>
              <span>•</span>
              <span>{user?.phone || 'No phone added'}</span>
              <span>•</span>
              <Link href="/account" className="text-brand-800 underline">Account settings</Link>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/list-property"
            className="flex items-center gap-1.5 px-5 py-2.5 bg-[var(--mint)] hover:bg-[var(--sage)] text-[var(--action)] text-xs font-bold rounded-xl shadow-sm transition"
          >
            <PlusCircle className="w-4 h-4 text-emerald-400" />
            <span>Post New Listing</span>
          </Link>
        </div>
      </div>

      <Segmented
        label="Lister dashboard sections"
        options={[
          { value: 'listings', label: 'Listings', icon: <Building2 size={17} aria-hidden="true" /> },
          { value: 'inquiries', label: 'Inquiries', icon: <Inbox size={17} aria-hidden="true" /> },
          { value: 'versions', label: 'Version history', icon: <History size={17} aria-hidden="true" /> },
          { value: 'verification', label: 'Contact', icon: <ShieldCheck size={17} aria-hidden="true" /> },
        ]}
        value={activeTab}
        onChange={setActiveTab}
      />

      {/* 3. TAB 1: MY PROPERTIES */}
      {activeTab === 'listings' && (
        <div className="space-y-6">
          {/* Status Filter Pills */}
          <div className="flex flex-wrap gap-2 text-xs">
            {[
              { id: 'all', label: 'All Listings' },
              { id: 'published', label: 'Published & Live' },
              { id: 'pending_review', label: 'In Review' },
              { id: 'draft', label: 'Drafts' },
              { id: 'paused', label: 'Paused' },
              { id: 'sold', label: 'Sold / Rented' },
            ].map((s) => (
              <button
                key={s.id}
                onClick={() => setStatusFilter(s.id as any)}
                className={`min-h-11 px-3 rounded-xl font-semibold transition ${
                  statusFilter === s.id
                    ? 'bg-[var(--mint)] text-[var(--heading)]'
                    : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {filteredProperties.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-stone-200 space-y-3">
              <Building2 className="w-10 h-10 text-slate-600 mx-auto" />
              <h3 className="font-bold text-stone-800 text-sm">No properties in this category</h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Ready to find buyers or tenants? Create your first property listing in minutes.
              </p>
              <Link
                href="/list-property"
                className="inline-block px-5 py-2.5 bg-[var(--mint)] text-[var(--action)] rounded-xl text-xs font-bold"
              >
                Post New Property
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredProperties.map((prop) => (
                <div
                  key={prop.id}
                  className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
                >
                  <div className="flex w-full min-w-0 items-center gap-3 md:w-auto">
                    <div className="relative w-16 sm:w-24 h-20 rounded-xl overflow-hidden shrink-0 bg-stone-100">
                      <img
                        src={prop.media?.[0]?.url || '/images/home-exterior.jpg'}
                        alt={prop.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                            prop.status === 'published'
                              ? 'bg-emerald-100 text-emerald-800'
                              : prop.status === 'pending_review'
                              ? 'bg-amber-100 text-amber-800'
                              : prop.status === 'paused'
                              ? 'bg-stone-100 text-stone-600'
                              : 'bg-stone-200 text-stone-700'
                          }`}
                        >
                          {prop.status.replace('_', ' ')}
                        </span>
                        <span className="text-xs font-bold text-brand-800">
                          {formatIndianPrice(prop.price, { perMonth: prop.transaction_type === 'rent' })}
                        </span>
                      </div>
                      <h3 className="font-bold text-stone-800 text-sm truncate">{prop.title}</h3>
                      <div className="text-xs text-stone-500 truncate">
                        {prop.location?.locality}, {prop.location?.city} • {prop.views_count} views
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end pt-3 md:pt-0 border-t md:border-t-0 border-stone-100">
                    <Link
                      href={`/properties/${prop.id}`}
                      className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 transition"
                    >
                      View Live
                    </Link>

                    <button
                      onClick={() => handleViewVersions(prop)}
                      className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 transition"
                    >
                      History
                    </button>

                    {!['sold','rented','archived'].includes(prop.status) && (
                      <button type="button" className="ui-button ui-button-secondary" onClick={() => setEditing(prop)}>Edit</button>
                    )}
                    {['draft','changes_requested','rejected'].includes(prop.status) && (
                      <button type="button" className="ui-button ui-button-primary" onClick={() => handleUpdateStatus(prop.id, 'pending_review')}>Submit for review</button>
                    )}
                    {prop.status === 'published' ? (
                      <button
                        onClick={() => handleUpdateStatus(prop.id, 'paused')}
                        className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs font-bold text-stone-700 transition"
                      >
                        Pause Ad
                      </button>
                    ) : prop.status === 'paused' ? (
                      <button
                        onClick={() => handleUpdateStatus(prop.id, 'published')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-700 transition"
                      >
                        Resume Ad
                      </button>
                    ) : null}

                    {prop.status === 'published' && (
                      <button
                        onClick={() => handleUpdateStatus(prop.id, 'sold')}
                        className="px-3 py-1.5 rounded-lg bg-[var(--mint)] hover:bg-[var(--sage)] text-[var(--action)] text-xs font-bold transition"
                      >
                        Mark as Sold
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. TAB 2: INQUIRIES & LEADS */}
      {activeTab === 'inquiries' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-stone-900">Buyer &amp; Tenant Inquiries</h2>
            <span className="text-xs text-stone-500 font-medium">{inquiries.length} inquiries received</span>
          </div>

          {inquiries.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-stone-200">
              <Inbox className="w-10 h-10 text-slate-600 mx-auto mb-2" />
              <p className="text-xs text-stone-500">No leads or inquiries received yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
                    <div>
                      <span className="font-bold text-stone-900 text-sm">{inq.sender_name}</span>
                      <span className="text-xs text-slate-600 ml-2 font-medium">
                        {formatIndianDate(inq.created_at)}
                      </span>
                    </div>
                    <span className="bg-emerald-50 text-emerald-800 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full">
                      Status: {inq.status}
                    </span>
                  </div>

                  <p className="text-xs text-stone-700 leading-relaxed bg-stone-50 p-3 rounded-xl">
                    &ldquo;{inq.message}&rdquo;
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
                    <div className="flex items-center gap-4 text-stone-600">
                      {inq.sender_phone && <a href={`tel:${inq.sender_phone}`} className="text-brand-800 underline">
                        {inq.sender_phone}
                      </a>}
                      {inq.scheduled_date && (
                        <span className="flex items-center gap-1 text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded-md">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Visit Date: {formatIndianDate(inq.scheduled_date)}</span>
                        </span>
                      )}
                    </div>

                    {inq.conversation_id && <Link className="ui-button ui-button-secondary" href={`/inbox?thread=${inq.conversation_id}`}>Reply in Bhoomi</Link>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. TAB 3: IMMUTABLE VERSION HISTORY */}
      {activeTab === 'versions' && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-stone-100 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-stone-900">Listing Change History &amp; Versions</h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Immutable audit snapshots created whenever property details, pricing, or moderation status changes.
              </p>
            </div>
            {selectedPropertyForVersions && (
              <span className="text-xs font-bold bg-brand-50 text-brand-800 px-3 py-1 rounded-full">
                {selectedPropertyForVersions.title}
              </span>
            )}
          </div>

          {selectedPropertyVersions.length === 0 ? (
            <div className="p-8 text-center text-xs text-stone-500">
              Select a property from the &ldquo;My Properties&rdquo; tab and click &ldquo;History&rdquo; to view audit snapshots.
            </div>
          ) : (
            <div className="space-y-4">
              {selectedPropertyVersions.map((v) => (
                <div
                  key={v.id}
                  className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-stone-800 text-sm">
                      Version #{v.version_number}
                    </span>
                    <span className="text-slate-600 font-medium">{formatIndianDate(v.created_at)}</span>
                  </div>

                  <div className="text-stone-700 font-medium">
                    Reason: <strong>{v.change_reason || 'Property details updated'}</strong>
                  </div>

                  <div className="text-stone-500">
                    Recorded by: <strong>{v.actor_name}</strong>
                  </div>

                  {/* Snapshot Preview */}
                  <div className="mt-2 p-3 bg-white rounded-xl border border-stone-200 font-mono text-[11px] text-stone-600 overflow-x-auto">
                    <pre>{JSON.stringify(v.snapshot, null, 2)}</pre>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'verification' && (
        <div className="ui-card max-w-2xl space-y-4 p-6">
          <h2 className="text-lg font-semibold">Contact information</h2>
          <p>Your phone number is optional and private.</p>
          <Link href="/account" className="ui-button ui-button-secondary">Edit contact information</Link>
        </div>
      )}
    </div>
  );
}
