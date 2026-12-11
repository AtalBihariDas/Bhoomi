'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Secure Admin & Listing Moderation Panel
// ==============================================================================

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth/context';
import { Property, UserProfile, AuditLog, PropertyReport, ListingStatus } from '@/types';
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

  const [pendingQueue, setPendingQueue] = useState<Property[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [reportsList, setReportsList] = useState<PropertyReport[]>([]);
  const [duplicateQuery, setDuplicateQuery] = useState({ lat: 18.5362, lng: 73.894, price: 52000000 });
  const [duplicateResults, setDuplicateResults] = useState<Property[]>([]);

  const [moderationNotes, setModerationNotes] = useState('');
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');

  const isStaff = user?.role === 'admin' || user?.role === 'moderator';

  const loadData = async () => {
    try {
      // Pending review queue
      const qRes = await fetch('/api/admin/moderation');
      const qData = await qRes.json();
      if (qData.success) {
        setPendingQueue(qData.data);
        if (qData.data.length > 0 && !selectedProperty) {
          setSelectedProperty(qData.data[0]);
        }
      }

      // Users
      const uRes = await fetch('/api/admin/users');
      const uData = await uRes.json();
      if (uData.success) setUsersList(uData.data);

      // Audit logs
      const aRes = await fetch('/api/admin/audit-logs');
      const aData = await aRes.json();
      if (aData.success) setAuditLogs(aData.data);

      // Reports
      const rRes = await fetch('/api/reports');
      const rData = await rRes.json();
      if (rData.success) setReportsList(rData.data);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    }
  };

  useEffect(() => {
    if (isStaff) {
      loadData();
    }
  }, [user, isStaff]);

  const handleModerationDecision = async (decision: 'published' | 'rejected' | 'changes_requested') => {
    if (!selectedProperty || !user) return;
    setIsProcessing(true);
    setActionSuccess('');

    try {
      const res = await fetch('/api/admin/moderation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          propertyId: selectedProperty.id,
          reviewerId: user.id,
          decision,
          notes: moderationNotes || `Decision: ${decision}`,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);

      setActionSuccess(`Listing "${selectedProperty.title}" successfully ${decision}!`);
      setModerationNotes('');
      // Reload queue
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Action failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleToggleSuspension = async (targetUserId: string, currentStatus: boolean) => {
    if (!user) return;
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: targetUserId,
          isSuspended: !currentStatus,
          suspensionReason: currentStatus ? undefined : 'Administrative compliance suspension',
          actorId: user.id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setUsersList((prev) =>
          prev.map((u) => (u.id === targetUserId ? { ...u, is_suspended: !currentStatus } : u))
        );
      }
    } catch (err) {
      alert('Failed to modify account suspension status.');
    }
  };

  const checkDuplicates = async () => {
    try {
      const res = await fetch(
        `/api/admin/duplicates?lat=${duplicateQuery.lat}&lng=${duplicateQuery.lng}&price=${duplicateQuery.price}`
      );
      const data = await res.json();
      if (data.success) {
        setDuplicateResults(data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!isStaff) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 bg-white rounded-3xl border border-rose-200 text-center space-y-4 shadow-xl">
        <Lock className="w-12 h-12 text-rose-600 mx-auto" />
        <h2 className="text-xl font-bold text-stone-900">Restricted Administration Access</h2>
        <p className="text-xs text-stone-600">
          You are currently signed in with role: <strong>{user?.role || 'Guest'}</strong>.
          Only accounts with Moderator or Administrator privileges may access this compliance panel.
        </p>
        <p className="text-xs text-stone-500">
          Use the <strong>Demo Persona Switcher</strong> in the top header bar to test with Moderator or Admin role.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* 1. ADMIN HEADER */}
      <div className="bg-stone-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-bold shadow-md">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black">Bhoomi Compliance &amp; Admin Panel</h1>
            <p className="text-xs text-stone-400 mt-0.5">
              Signed in as: <strong>{user?.full_name}</strong> ({user?.role?.toUpperCase()}) • Immutable Audit Logging Active
            </p>
          </div>
        </div>

        <button
          onClick={loadData}
          className="flex items-center gap-1.5 px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-bold transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Queue</span>
        </button>
      </div>

      {/* 2. KPI METRICS CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
            Pending Moderation
          </span>
          <div className="text-2xl font-black text-stone-900">{pendingQueue.length}</div>
          <span className="text-[11px] text-stone-500">Awaiting approval</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-700">
            Registered Users
          </span>
          <div className="text-2xl font-black text-stone-900">{usersList.length}</div>
          <span className="text-[11px] text-stone-500">Across Indian cities</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
            Flagged Reports
          </span>
          <div className="text-2xl font-black text-stone-900">{reportsList.length}</div>
          <span className="text-[11px] text-stone-500">Citizen complaints</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600">
            Audit Records
          </span>
          <div className="text-2xl font-black text-stone-900">{auditLogs.length}</div>
          <span className="text-[11px] text-stone-500">Append-only trail</span>
        </div>
      </div>

      {/* 3. ADMIN TABS */}
      <div className="flex border-b border-stone-200 gap-2 overflow-x-auto pb-1 text-xs sm:text-sm font-bold">
        {[
          { id: 'moderation', label: `Review Queue (${pendingQueue.length})`, icon: ShieldAlert },
          { id: 'duplicates', label: 'Duplicate Investigator', icon: Search },
          { id: 'users', label: 'User & Lister Management', icon: Users },
          { id: 'reports', label: 'Reports Desk', icon: AlertTriangle },
          { id: 'audit', label: 'Audit Trail', icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-5 py-3 rounded-t-xl transition whitespace-nowrap border-b-2 ${
                isActive
                  ? 'border-purple-600 text-purple-900 bg-white shadow-sm'
                  : 'border-transparent text-stone-500 hover:text-stone-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 4. TAB 1: MODERATION REVIEW QUEUE */}
      {activeTab === 'moderation' && (
        <div className="space-y-6">
          {actionSuccess && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>{actionSuccess}</span>
            </div>
          )}

          {pendingQueue.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-stone-200 space-y-2">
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
                  <div
                    key={item.id}
                    onClick={() => setSelectedProperty(item)}
                    className={`p-4 rounded-2xl border cursor-pointer transition ${
                      selectedProperty?.id === item.id
                        ? 'bg-purple-50/70 border-purple-400 shadow-md ring-2 ring-purple-200'
                        : 'bg-white border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-stone-800 mb-1">
                      <span className="truncate">{item.title}</span>
                      <span className="text-purple-700 font-black">
                        {formatIndianPrice(item.price)}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-500">
                      {item.location?.locality}, {item.location?.city} • Lister:{' '}
                      <strong>{item.lister?.full_name}</strong>
                    </div>
                  </div>
                ))}
              </div>

              {/* Review Inspector Desk */}
              {selectedProperty && (
                <div className="lg:col-span-7 bg-white rounded-3xl border border-stone-200 p-6 space-y-6 shadow-sm">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-100 px-2.5 py-0.5 rounded-full">
                      Compliance Inspection
                    </span>
                    <h2 className="text-xl font-black text-stone-900 mt-2">
                      {selectedProperty.title}
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Submitted at: {formatIndianDate(selectedProperty.submitted_at)}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs bg-stone-50 p-4 rounded-2xl border border-stone-200">
                    <div>
                      <span className="text-stone-400 block text-[10px]">Asking Price:</span>
                      <span className="font-bold text-stone-900">
                        {formatIndianPrice(selectedProperty.price)}
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-400 block text-[10px]">Location:</span>
                      <span className="font-bold text-stone-900">
                        {selectedProperty.location?.locality}, {selectedProperty.location?.city}
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-400 block text-[10px]">Coordinates:</span>
                      <span className="font-mono text-stone-800">
                        {selectedProperty.location?.latitude.toFixed(4)},{' '}
                        {selectedProperty.location?.longitude.toFixed(4)}
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-400 block text-[10px]">Lister Phone Verified:</span>
                      <span className="font-bold text-emerald-700">
                        {selectedProperty.lister?.phone_verified ? 'Yes (Verified)' : 'Pending'}
                      </span>
                    </div>
                  </div>

                  {/* Moderation Notes Input */}
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Moderator Review Notes / Decision Justification (Immutable Log)
                    </label>
                    <textarea
                      rows={3}
                      value={moderationNotes}
                      onChange={(e) => setModerationNotes(e.target.value)}
                      placeholder="e.g. Cross-referenced RERA registration ID and approved municipal boundary..."
                      className="w-full text-xs p-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-purple-600 resize-none"
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-3 gap-3 pt-2">
                    <button
                      onClick={() => handleModerationDecision('published')}
                      disabled={isProcessing}
                      className="py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve &amp; Publish</span>
                    </button>

                    <button
                      onClick={() => handleModerationDecision('changes_requested')}
                      disabled={isProcessing}
                      className="py-2.5 bg-amber-500 hover:bg-amber-400 text-stone-950 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
                    >
                      <AlertTriangle className="w-4 h-4" />
                      <span>Request Changes</span>
                    </button>

                    <button
                      onClick={() => handleModerationDecision('rejected')}
                      disabled={isProcessing}
                      className="py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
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
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-6">
          <div>
            <h2 className="text-lg font-black text-stone-900">Spatial Proximity &amp; Duplicate Detector</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Scans PostGIS coordinate clusters within 100 meters and ±15% price band to identify duplicated listings across brokers.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Target Latitude</label>
              <input
                type="number"
                step="0.0001"
                value={duplicateQuery.lat}
                onChange={(e) => setDuplicateQuery({ ...duplicateQuery, lat: Number(e.target.value) })}
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Target Longitude</label>
              <input
                type="number"
                step="0.0001"
                value={duplicateQuery.lng}
                onChange={(e) => setDuplicateQuery({ ...duplicateQuery, lng: Number(e.target.value) })}
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Target Price (INR)</label>
              <input
                type="number"
                value={duplicateQuery.price}
                onChange={(e) => setDuplicateQuery({ ...duplicateQuery, price: Number(e.target.value) })}
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 font-mono"
              />
            </div>
            <div className="pt-5">
              <button
                onClick={checkDuplicates}
                className="w-full py-2.5 bg-purple-700 hover:bg-purple-600 text-white rounded-xl text-xs font-bold transition shadow-sm"
              >
                Scan Proximity
              </button>
            </div>
          </div>

          <div className="pt-2">
            <h4 className="text-xs font-bold uppercase text-stone-500 mb-3">
              Scan Results ({duplicateResults.length} potential matches found):
            </h4>
            {duplicateResults.length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-400 bg-stone-50 rounded-2xl">
                No duplicate listing detected in this proximity radius.
              </div>
            ) : (
              <div className="space-y-2">
                {duplicateResults.map((res) => (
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
                    <div className="text-right font-black text-amber-900">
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
      {activeTab === 'users' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-6">
          <div>
            <h2 className="text-lg font-black text-stone-900">Platform Accounts &amp; Identities</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Manage permissions, phone verification status, and account suspension enforcement.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-500 uppercase text-[10px] tracking-wider border-b">
                <tr>
                  <th className="p-3">User</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Phone Verification</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {usersList.map((u) => (
                  <tr key={u.id} className="hover:bg-stone-50/50">
                    <td className="p-3">
                      <div className="font-bold text-stone-800">{u.full_name}</div>
                      <div className="text-stone-400 text-[11px]">{u.email}</div>
                    </td>
                    <td className="p-3 font-semibold capitalize">{u.role}</td>
                    <td className="p-3">
                      {u.phone_verified ? (
                        <span className="text-emerald-700 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {u.phone}
                        </span>
                      ) : (
                        <span className="text-amber-600 font-medium">Unverified</span>
                      )}
                    </td>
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
                      {u.role !== 'admin' && (
                        <button
                          onClick={() => handleToggleSuspension(u.id, u.is_suspended)}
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
      {activeTab === 'reports' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-4">
          <h2 className="text-lg font-black text-stone-900">User Complaints &amp; Fraud Reports</h2>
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
                    <span className="text-stone-400 font-normal">{formatIndianDate(r.created_at)}</span>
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
      {activeTab === 'audit' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-4">
          <h2 className="text-lg font-black text-stone-900">Immutable Administrative Audit Log</h2>
          <div className="space-y-2">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="font-mono font-bold text-purple-800 mr-2">{log.action}</span>
                  <span className="text-stone-600">by {log.actor_name || 'System'}</span>
                  <div className="text-[11px] text-stone-400 font-mono mt-0.5">
                    {JSON.stringify(log.details)}
                  </div>
                </div>
                <span className="text-[11px] text-stone-400 font-medium shrink-0">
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
