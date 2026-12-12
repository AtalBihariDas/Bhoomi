'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Secure Admin & Listing Moderation Panel
// ==============================================================================

import { Segmented, Toast } from '@/components/ui/primitives';
import { useCallback, useRef, useState } from 'react';
import { ApiRequestError, requestApi } from '@/lib/api/client';
import { useForegroundRefresh } from '@/lib/client/foreground-refresh';
import { useAuth } from '@/lib/auth/context';
import type { Property, UserProfile, AuditLog, PropertyReport } from '@/types';
import { formatIndianPrice, formatIndianDate } from '@/lib/formatters';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Users,
  Building2,
  FileText,
  History,
  Lock,
  Search,
  Eye,
  RefreshCw,
  UserX,
  UserCheck,
} from 'lucide-react';
import Link from 'next/link';

export default function AdminPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'moderation' | 'duplicates' | 'users' | 'reports' | 'audit'>('moderation');

  const [workspace, setWorkspace] = useState<{
    queue: Property[];
    users: UserProfile[];
    audit: AuditLog[];
    reports: PropertyReport[];
  } | null>(null);
  const [duplicateQuery, setDuplicateQuery] = useState({ lat: 18.5362, lng: 73.894, price: 52000000 });
  const [duplicateResults, setDuplicateResults] = useState<Property[] | null>(null);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);
  const [duplicateError, setDuplicateError] = useState('');
  const [selectedId, setSelectedId] = useState<string>();
  const [notes, setNotes] = useState<{ listingId: string; text: string }>();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const refreshVersion = useRef(0);
  const processing = useRef(false);

  const pendingQueue = workspace?.queue ?? [];
  const usersList = workspace?.users ?? [];
  const auditLogs = workspace?.audit ?? [];
  const reportsList = workspace?.reports ?? [];
  const selectedProperty = pendingQueue.find(({ id }) => id === selectedId) ?? pendingQueue[0];
  const moderationNotes = selectedProperty && notes?.listingId === selectedProperty.id ? notes.text : '';
  const isStaff = user?.role === 'admin' || user?.role === 'moderator';

  const loadData = useCallback(async (signal?: AbortSignal) => {
    if (processing.current) return;
    const version = ++refreshVersion.current;
    setIsRefreshing(true);
    try {
      const [queue, accounts, audit, reports] = await Promise.all([
        requestApi<Property[]>('/api/admin/moderation', { signal }),
        requestApi<UserProfile[]>('/api/admin/users', { signal }),
        requestApi<AuditLog[]>('/api/admin/audit-logs', { signal }),
        requestApi<PropertyReport[]>('/api/reports', { signal }),
      ]);
      if (signal?.aborted || version !== refreshVersion.current) return;
      setWorkspace({ queue: queue.data, users: accounts.data, audit: audit.data, reports: reports.data });
      setLoadError('');
    } catch (error) {
      if (signal?.aborted || version !== refreshVersion.current) return;
      if (error instanceof ApiRequestError && (error.status === 401 || error.status === 403)) {
        setWorkspace(null);
        setDuplicateResults(null);
        setNotes(undefined);
        setLoadError('Your administration access has expired or changed.');
      } else {
        setLoadError('Could not refresh administration data.');
      }
    } finally {
      if (!signal?.aborted && version === refreshVersion.current) setIsRefreshing(false);
    }
  }, []);

  useForegroundRefresh(loadData, 45_000, isStaff);

  async function runAction(action: () => Promise<void>) {
    if (processing.current) return;
    processing.current = true;
    refreshVersion.current++;
    setIsProcessing(true);
    setActionError('');
    setActionSuccess('');
    try {
      await action();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not complete the action.');
    } finally {
      processing.current = false;
      setIsProcessing(false);
      await loadData();
    }
  }

  async function handleModerationDecision(decision: 'published' | 'rejected' | 'changes_requested') {
    if (!selectedProperty || !isStaff) return;
    await runAction(async () => {
      await requestApi('/api/admin/moderation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ propertyId: selectedProperty.id, decision, notes: moderationNotes }),
      });

      setActionSuccess(`Listing “${selectedProperty.title}” updated to ${decision.replaceAll('_', ' ')}.`);
      setWorkspace((current) => current && ({
        ...current, queue: current.queue.filter(({ id }) => id !== selectedProperty.id),
      }));
      setNotes(undefined);
    });
  }

  async function handleToggleSuspension(targetUserId: string, currentStatus: boolean) {
    if (user?.role !== 'admin') return;
    await runAction(async () => {
      await requestApi('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: targetUserId,
          isSuspended: !currentStatus,
          suspensionReason: currentStatus ? undefined : 'Administrative compliance suspension',
        }),
      });

      setWorkspace((current) => current && ({
        ...current,
        users: current.users.map((account) => account.id === targetUserId
          ? { ...account, is_suspended: !currentStatus } : account),
      }));
      setActionSuccess(currentStatus ? 'Account restored.' : 'Account suspended.');
    });
  }

  async function checkDuplicates() {
    setCheckingDuplicates(true);
    setDuplicateError('');
    setDuplicateResults(null);
    const query = new URLSearchParams({
      lat: String(duplicateQuery.lat), lng: String(duplicateQuery.lng), price: String(duplicateQuery.price),
    });
    try {
      const { data } = await requestApi<Property[]>(`/api/admin/duplicates?${query}`);
      setDuplicateResults(data);
    } catch (error) {
      setDuplicateError(error instanceof Error ? error.message : 'Could not check duplicates.');
    } finally {
      setCheckingDuplicates(false);
    }
  }

  if (!isStaff) {
    return (
      <div className="max-w-xl mx-4 sm:mx-auto my-12 p-6 bg-white rounded-2xl border border-rose-200 text-center space-y-4 shadow-[var(--shadow)]">
        <Lock className="w-12 h-12 text-rose-600 mx-auto" />
        <h2 className="text-xl font-bold text-stone-900">Restricted Administration Access</h2>
        <p className="text-xs text-stone-600">
          You are currently signed in with role: <strong>{user?.role || 'Guest'}</strong>.
          Only accounts with Moderator or Administrator privileges may access this compliance panel.
        </p>
        <p className="text-xs text-stone-500">
          An administrator can grant access in the database.
        </p>
      </div>
    );
  }

  return (
    <div className="page-shell py-8 space-y-8">
      {/* 1. ADMIN HEADER */}
      <div className="bg-[var(--mint)] text-[var(--heading)] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-[var(--shadow)]">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[var(--powder)] text-[var(--action)] flex items-center justify-center font-bold shadow-md">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold">Administration</h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Signed in as: <strong>{user?.full_name}</strong> ({user?.role?.toUpperCase()})
            </p>
          </div>
        </div>

        <button
          onClick={() => void loadData()}
          disabled={isRefreshing || isProcessing}
          className="flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-[var(--mint)] text-[var(--heading)] rounded-xl text-xs font-bold transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{isRefreshing ? 'Refreshing…' : 'Refresh administration'}</span>
        </button>
      </div>

      {(loadError || actionError) && <p role="alert" className="ui-card p-4 text-sm text-red-700">{actionError || loadError}</p>}
      {!workspace && !loadError && <p role="status">Loading administration…</p>}

      {/* 2. KPI METRICS CARDS */}
      <div className="grid grid-cols-1 min-[380px]:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
            Pending Moderation
          </span>
          <div className="text-2xl font-semibold text-stone-900">{workspace ? pendingQueue.length : '—'}</div>
          <span className="text-[11px] text-stone-500">Awaiting approval</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-700">
            Registered Users
          </span>
          <div className="text-2xl font-semibold text-stone-900">{workspace ? usersList.length : '—'}</div>
          <span className="text-[11px] text-stone-500">Across Indian cities</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
            Flagged Reports
          </span>
          <div className="text-2xl font-semibold text-stone-900">{workspace ? reportsList.length : '—'}</div>
          <span className="text-[11px] text-stone-500">Citizen complaints</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600">
            Audit Records
          </span>
          <div className="text-2xl font-semibold text-stone-900">{workspace ? auditLogs.length : '—'}</div>
          <span className="text-[11px] text-stone-500">Append-only trail</span>
        </div>
      </div>

      <Segmented
        label="Administration sections"
        options={[
          { value: 'moderation', label: 'Review queue', icon: <ShieldAlert size={17} aria-hidden="true" /> },
          { value: 'duplicates', label: 'Duplicates', icon: <Search size={17} aria-hidden="true" /> },
          { value: 'users', label: 'Users', icon: <Users size={17} aria-hidden="true" /> },
          { value: 'reports', label: 'Reports', icon: <AlertTriangle size={17} aria-hidden="true" /> },
          { value: 'audit', label: 'Audit trail', icon: <History size={17} aria-hidden="true" /> },
        ]}
        value={activeTab}
        onChange={setActiveTab}
      />

      {actionSuccess && <Toast onDismiss={() => setActionSuccess('')}>{actionSuccess}</Toast>}

      {/* 4. TAB 1: MODERATION REVIEW QUEUE */}
      {workspace && activeTab === 'moderation' && (
        <div className="space-y-6">
          {pendingQueue.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-stone-200 space-y-2">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h3 className="font-bold text-stone-900 text-sm">Review Queue is Clear!</h3>
              <p className="text-xs text-stone-500">
                All pan-India listings have been moderated and decisions recorded.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Queue List */}
              <div className="lg:col-span-5 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Select Item to Review:
                </h3>
                {pendingQueue.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    aria-pressed={selectedProperty?.id === item.id}
                    disabled={isProcessing}
                    onClick={() => { setSelectedId(item.id); setNotes(undefined); }}
                    className={`block w-full text-left p-4 rounded-2xl border transition ${
                      selectedProperty?.id === item.id
                        ? 'bg-purple-50/70 border-purple-400 shadow-md ring-2 ring-purple-200'
                        : 'bg-white border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-stone-800 mb-1">
                      <span className="truncate">{item.title}</span>
                      <span className="text-purple-700 font-semibold">
                        {formatIndianPrice(item.price)}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-500">
                      {item.location?.locality}, {item.location?.city} • Lister:{' '}
                      <strong>{item.lister?.full_name}</strong>
                    </div>
                  </button>
                ))}
              </div>

              {/* Review Inspector Desk */}
              {selectedProperty && (
                <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-6 space-y-6 shadow-sm">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-100 px-2.5 py-0.5 rounded-full">
                      Compliance Inspection
                    </span>
                    <h2 className="text-xl font-semibold text-stone-900 mt-2">
                      {selectedProperty.title}
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Submitted at: {formatIndianDate(selectedProperty.submitted_at)}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs bg-stone-50 p-4 rounded-2xl border border-stone-200">
                    <div>
                      <span className="text-slate-600 block text-[10px]">Asking Price:</span>
                      <span className="font-bold text-stone-900">
                        {formatIndianPrice(selectedProperty.price)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-600 block text-[10px]">Location:</span>
                      <span className="font-bold text-stone-900">
                        {selectedProperty.location?.locality}, {selectedProperty.location?.city}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-600 block text-[10px]">Coordinates:</span>
                      <span className="font-mono text-stone-800">
                        {selectedProperty.location?.latitude.toFixed(4)},{' '}
                        {selectedProperty.location?.longitude.toFixed(4)}
                      </span>
                    </div>

                  </div>

                  {/* Moderation Notes Input */}
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="admindashboard-moderator-review-notes-decision-justification-immutable-log">
                      Moderator Review Notes / Decision Justification (Immutable Log)
                    </label>
                    <textarea id="admindashboard-moderator-review-notes-decision-justification-immutable-log"
                      rows={3}
                      value={moderationNotes}
                      onChange={(e) => setNotes({ listingId: selectedProperty.id, text: e.target.value })}
                      maxLength={2000}
                      disabled={isProcessing}
                      placeholder="e.g. Cross-referenced RERA registration ID and approved municipal boundary..."
                      className="w-full text-xs p-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-purple-600 resize-none"
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="grid gap-3 pt-2 sm:grid-cols-3">
                    <button
                      onClick={() => handleModerationDecision('published')}
                      disabled={isProcessing}
                      className="py-2.5 bg-[var(--mint)] hover:bg-[var(--sage)] text-[var(--action)] rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve &amp; Publish</span>
                    </button>

                    <button
                      onClick={() => handleModerationDecision('changes_requested')}
                      disabled={isProcessing}
                      className="py-2.5 bg-[var(--sand)] hover:bg-amber-100 text-amber-900 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
                    >
                      <AlertTriangle className="w-4 h-4" />
                      <span>Request Changes</span>
                    </button>

                    <button
                      onClick={() => handleModerationDecision('rejected')}
                      disabled={isProcessing}
                      className="py-2.5 bg-rose-100 hover:bg-rose-200 text-rose-900 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Reject Listing</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 5. TAB 2: DUPLICATE INVESTIGATOR */}
      {activeTab === 'duplicates' && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">Spatial Proximity &amp; Duplicate Detector</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Scans PostGIS coordinate clusters within 100 meters and ±15% price band to identify duplicated listings across brokers.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="admindashboard-target-latitude">Target Latitude</label>
              <input id="admindashboard-target-latitude"
                type="number"
                step="0.0001"
                value={duplicateQuery.lat}
                onChange={(e) => setDuplicateQuery({ ...duplicateQuery, lat: Number(e.target.value) })}
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="admindashboard-target-longitude">Target Longitude</label>
              <input id="admindashboard-target-longitude"
                type="number"
                step="0.0001"
                value={duplicateQuery.lng}
                onChange={(e) => setDuplicateQuery({ ...duplicateQuery, lng: Number(e.target.value) })}
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="admindashboard-target-price-inr">Target Price (INR)</label>
              <input id="admindashboard-target-price-inr"
                type="number"
                value={duplicateQuery.price}
                onChange={(e) => setDuplicateQuery({ ...duplicateQuery, price: Number(e.target.value) })}
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 font-mono"
              />
            </div>
            <div className="pt-5">
              <button
                onClick={checkDuplicates}
                disabled={checkingDuplicates}
                className="w-full py-2.5 bg-[var(--powder)] hover:bg-blue-100 text-[var(--action)] rounded-xl text-xs font-bold transition shadow-sm"
              >
                {checkingDuplicates ? 'Scanning…' : 'Scan proximity'}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <h4 className="text-xs font-bold uppercase text-stone-500 mb-3">
              {duplicateResults ? `Potential matches (${duplicateResults.length})` : 'Scan results'}
            </h4>
            {duplicateError && <p role="alert" className="text-sm text-red-700">{duplicateError}</p>}
            {!duplicateError && !duplicateResults && <p className="text-sm">{checkingDuplicates ? 'Checking nearby listings…' : 'Run a scan to check nearby listings.'}</p>}
            {duplicateResults?.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-600 bg-stone-50 rounded-2xl">
                No duplicate listing detected in this proximity radius.
              </div>
            ) : (
              <div className="space-y-2">
                {duplicateResults?.map((res) => (
                  <div
                    key={res.id}
                    className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs flex justify-between items-center"
                  >
                    <div>
                      <div className="font-bold text-amber-950">{res.title}</div>
                      <div className="text-amber-800 text-[11px]">
                        {res.location?.locality}, {res.location?.city} • Listed by: {res.lister?.full_name}
                      </div>
                    </div>
                    <div className="text-right font-semibold text-amber-900">
                      {formatIndianPrice(res.price)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 6. TAB 3: USER & LISTER MANAGEMENT */}
      {workspace && activeTab === 'users' && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">Platform Accounts &amp; Identities</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Review account roles and suspension status.
            </p>
          </div>

          <div tabIndex={0} role="region" aria-label="Scrollable user management table" className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-stone-50 text-stone-500 uppercase text-[10px] tracking-wider border-b">
                <tr>
                  <th className="p-3">User</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {usersList.map((u) => (
                  <tr key={u.id} className="hover:bg-stone-50/50">
                    <td className="p-3">
                      <div className="font-bold text-stone-800">{u.full_name}</div>
                      <div className="text-slate-600 text-[11px]">{u.email}</div>
                    </td>
                    <td className="p-3 font-semibold capitalize">{u.role}</td>

                    <td className="p-3">
                      {u.is_suspended ? (
                        <span className="bg-rose-100 text-rose-800 px-2 py-0.5 rounded text-[10px] font-bold">
                          Suspended
                        </span>
                      ) : (
                        <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      {user?.role === 'admin' && !['admin','moderator'].includes(u.role) && (
                        <button
                          onClick={() => handleToggleSuspension(u.id, u.is_suspended)}
                          disabled={isProcessing}
                          className={`px-3 py-1 rounded-lg font-bold text-[11px] transition ${
                            u.is_suspended
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                          }`}
                        >
                          {u.is_suspended ? 'Restore Account' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. TAB 4: FRAUD & COMPLAINTS DESK */}
      {workspace && activeTab === 'reports' && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold text-stone-900">User Complaints &amp; Fraud Reports</h2>
          {reportsList.length === 0 ? (
            <div className="p-8 text-center text-xs text-stone-500">No active complaints filed.</div>
          ) : (
            <div className="space-y-3">
              {reportsList.map((r) => (
                <div
                  key={r.id}
                  className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-xs space-y-2"
                >
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-rose-700">{r.reason}</span>
                    <span className="text-slate-600 font-normal">{formatIndianDate(r.created_at)}</span>
                  </div>
                  <p className="text-stone-700 leading-relaxed">&ldquo;{r.details}&rdquo;</p>
                  <div className="text-[11px] text-stone-500">
                    Target Property: <strong>{r.property?.title}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 8. TAB 5: IMMUTABLE AUDIT LOGS */}
      {workspace && activeTab === 'audit' && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold text-stone-900">Immutable Administrative Audit Log</h2>
          <div className="space-y-2">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="font-mono font-bold text-purple-800 mr-2">{log.action}</span>
                  <span className="text-stone-600">by {log.actor_name || 'System'}</span>
                  <div className="text-[11px] text-slate-600 font-mono mt-0.5">
                    {JSON.stringify(log.details)}
                  </div>
                </div>
                <span className="text-[11px] text-slate-600 font-medium shrink-0">
                  {formatIndianDate(log.created_at)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
