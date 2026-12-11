'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  Inbox,
  PlusCircle,
} from 'lucide-react';
import { useAuth } from '@/lib/auth/context';
import { Card, EmptyState, ListingSkeleton, Status } from '@/components/ui/primitives';
import { formatIndianDate, formatIndianPrice } from '@/lib/formatters';
import type { Inquiry, Property } from '@/types';

interface ConversationSummary {
  id: string;
  property_id: string;
  property_title?: string;
}

interface VisitRequest {
  id: string;
  conversation_id: string;
  requested_by: string;
  proposed_date: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  property_title?: string;
}

export function ListerOverview() {
  const { user } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [visits, setVisits] = useState<VisitRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');

    async function load() {
      try {
        const [propRes, inqRes, convRes] = await Promise.all([
          fetch('/api/properties/mine', { signal: controller.signal }).then((r) => r.json()),
          fetch('/api/inquiries', { signal: controller.signal }).then((r) => r.json()),
          fetch('/api/conversations', { signal: controller.signal }).then((r) => r.json()),
        ]);

        const mine = propRes?.success ? (propRes.data as Property[]) : [];
        const myInquiries = inqRes?.success ? (inqRes.data as Inquiry[]) : [];
        const convs = convRes?.success ? (convRes.data as ConversationSummary[]) : [];

        // Fetch visit requests for lister's properties' conversations.
        const ownedIds = new Set(mine.map((p) => p.id));
        const listerConvs = convs.filter((c) => ownedIds.has(c.property_id));
        const visitArrays = await Promise.all(
          listerConvs.slice(0, 20).map((c) =>
            fetch(`/api/visit-requests?conversationId=${c.id}`, { signal: controller.signal })
              .then((r) => (r.ok ? r.json() : null))
              .then((j) =>
                j?.success && Array.isArray(j.data)
                  ? (j.data as VisitRequest[]).map((v) => ({ ...v, property_title: c.property_title }))
                  : []
              )
          )
        );

        if (!controller.signal.aborted) {
          setProperties(mine);
          setInquiries(myInquiries);
          setVisits(visitArrays.flat());
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('Could not load dashboard metrics right now.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [user]);

  async function updateVisitStatus(id: string, status: 'accepted' | 'declined') {
    try {
      const res = await fetch('/api/visit-requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) throw new Error('Update failed');
      setVisits((curr) => curr.map((v) => (v.id === id ? { ...v, status } : v)));
    } catch {
      setError('Could not update visit request.');
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const totalProperties = properties.length;
  const activeListings = properties.filter((p) => p.status === 'published').length;
  const draftListings = properties.filter((p) => p.status === 'draft').length;
  const pendingApprovals = properties.filter((p) => p.status === 'pending_review').length;
  const totalViews = properties.reduce((acc, p) => acc + (p.views_count || 0), 0);
  const newInquiries = inquiries.filter((i) => i.status === 'new').length;
  const upcomingVisits = visits.filter(
    (v) => (v.status === 'pending' || v.status === 'accepted') && v.proposed_date >= today
  );

  const stats = [
    { label: 'Total Properties', value: totalProperties, icon: Building2 },
    { label: 'Active Listings', value: activeListings, icon: CheckCircle2 },
    { label: 'Draft Listings', value: draftListings, icon: FileEdit },
    { label: 'Pending Approvals', value: pendingApprovals, icon: Clock },
    { label: 'Property Views', value: totalViews, icon: Eye },
    { label: 'New Inquiries', value: newInquiries, icon: Inbox },
    { label: 'Upcoming Visits', value: upcomingVisits.length, icon: Calendar },
  ];

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="section-title">Lister Dashboard</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage your property portfolio, track views, and respond to buyer inquiries.
          </p>
        </div>
        <Link href="/list-property" className="ui-button ui-button-primary">
          <PlusCircle size={17} aria-hidden="true" /> Post New Property
        </Link>
      </div>

      {error && (
        <p role="alert" className="ui-card p-4 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <ListingSkeleton />
      ) : (
        <>
          <section aria-labelledby="lister-stats-heading">
            <h2 id="lister-stats-heading" className="sr-only">
              Portfolio statistics
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {stats.map(({ label, value, icon: Icon }) => (
                <Card key={label} className="flex items-center gap-3 p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--sage)] text-[var(--action)]">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[var(--muted)]">{label}</p>
                    <p className="text-xl font-bold text-[var(--heading)]">{value}</p>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section aria-labelledby="upcoming-visits-heading" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 id="upcoming-visits-heading" className="text-base font-semibold text-[var(--heading)]">
                  Upcoming Property Visits
                </h2>
                <Link href="/inbox" className="ui-button ui-button-quiet !px-2 text-xs">
                  Open Inbox
                </Link>
              </div>
              {upcomingVisits.length === 0 ? (
                <Card className="p-5 text-sm text-[var(--muted)]">
                  No upcoming property visits scheduled yet.
                </Card>
              ) : (
                <div className="space-y-3">
                  {upcomingVisits.map((visit) => (
                    <Card key={visit.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[var(--heading)]">
                          {visit.property_title || 'Property Visit'}
                        </p>
                        <p className="text-xs text-[var(--muted)]">
                          Proposed date: {formatIndianDate(visit.proposed_date)} •{' '}
                          <span className="uppercase">{visit.status}</span>
                        </p>
                      </div>
                      {visit.status === 'pending' && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => updateVisitStatus(visit.id, 'accepted')}
                            className="ui-button ui-button-primary !min-h-9 !px-3 text-xs"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => updateVisitStatus(visit.id, 'declined')}
                            className="ui-button ui-button-secondary !min-h-9 !px-3 text-xs"
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </section>

            <section aria-labelledby="recent-inquiries-heading" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 id="recent-inquiries-heading" className="text-base font-semibold text-[var(--heading)]">
                  Recent Inquiries
                </h2>
                <Link href="/inbox" className="ui-button ui-button-quiet !px-2 text-xs">
                  View all
                </Link>
              </div>
              {inquiries.length === 0 ? (
                <Card className="p-5 text-sm text-[var(--muted)]">
                  No buyer or tenant inquiries received yet.
                </Card>
              ) : (
                <div className="space-y-3">
                  {inquiries.slice(0, 4).map((inq) => (
                    <Card key={inq.id} className="space-y-1.5 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-semibold text-[var(--heading)]">{inq.sender_name}</p>
                        <Status tone="info">{inq.status}</Status>
                      </div>
                      <p className="line-clamp-2 text-sm text-[var(--body)]">{inq.message}</p>
                      <div className="flex items-center justify-between pt-1 text-xs text-[var(--muted)]">
                        <span>{formatIndianDate(inq.created_at)}</span>
                        {inq.conversation_id && (
                          <Link
                            href={`/inbox?thread=${inq.conversation_id}`}
                            className="font-semibold text-[var(--action)] hover:underline"
                          >
                            Reply
                          </Link>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section aria-labelledby="recent-listings-heading" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 id="recent-listings-heading" className="text-base font-semibold text-[var(--heading)]">
                Your Recent Listings
              </h2>
              <Link href="/my-properties" className="ui-button ui-button-secondary !min-h-9 !px-3 text-xs">
                Manage all properties
              </Link>
            </div>
            {properties.length === 0 ? (
              <EmptyState
                title="You haven't posted any properties yet"
                description="Create your first listing with photos, specifications, and location."
                action={
                  <Link href="/list-property" className="ui-button ui-button-primary">
                    <PlusCircle size={16} aria-hidden="true" /> Post New Property
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {properties.slice(0, 4).map((prop) => (
                  <Card key={prop.id} className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[var(--heading)]">{prop.title}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {formatIndianPrice(prop.price)} • {prop.location?.locality}, {prop.location?.city} •{' '}
                        {prop.views_count || 0} views
                      </p>
                    </div>
                    <Status tone={prop.status === 'published' ? 'success' : 'pending'}>{prop.status}</Status>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
