'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Listing Report & Fraud Alert Modal
// ==============================================================================

import React, { useState } from 'react';
import { Property } from '@/types';
import { useAuth } from '@/lib/auth/context';
import { Dialog } from '@/components/ui/Dialog';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

interface ReportModalProps {
  property: Property;
  isOpen: boolean;
  onClose: () => void;
}

export function ReportModal({ property, isOpen, onClose }: ReportModalProps) {
  const { user } = useAuth();
  const [reason, setReason] = useState('Price Discrepancy / Fake Price');
  const [details, setDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const reasonsList = [
    'Price Discrepancy / Fake Price',
    'Property Already Sold or Rented Out',
    'Incorrect Location / Misleading Photos',
    'Broker / Agent Impersonation',
    'Fraudulent RERA or Ownership Claim',
    'Other Suspicious Behavior',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          property_id: property.id,
          reporter_id: user?.id,
          reason,
          details,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit report');

      setIsDone(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog title="Report listing" className="max-w-md" onClose={onClose}>

      {isDone ? (
        <div className="text-center py-6 space-y-3">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-stone-800">Report Filed</h3>
          <p className="text-xs text-stone-600 leading-relaxed">
            Our moderation compliance team will inspect this listing and audit records. Thank you for keeping Bhoomi trustworthy.
          </p>
          <button
            onClick={onClose}
            className="mt-2 px-5 py-2 bg-[var(--mint)] text-[var(--heading)] rounded-xl text-xs font-bold hover:bg-[var(--sage)]"
          >
            Close
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-2 text-rose-600 font-bold text-sm">
            <AlertTriangle className="w-5 h-5" />
            <span>Report Listing</span>
          </div>

          <p className="text-xs text-stone-500">
            Flagging: <strong className="text-stone-800">{property.title}</strong>
          </p>

          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="reportmodal-reason-for-complaint">Reason for Complaint</label>
            <select id="reportmodal-reason-for-complaint"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-stone-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              {reasonsList.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1" htmlFor="reportmodal-detailed-description">Detailed Description</label>
            <textarea id="reportmodal-detailed-description"
              rows={3}
              required
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Please describe why this listing violates guidelines or has inaccurate details..."
              className="w-full text-xs p-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 bg-rose-100 hover:bg-rose-200 text-rose-900 rounded-xl text-xs font-bold transition disabled:opacity-50"
          >
            {isSubmitting ? 'Filing Report...' : 'Submit to Moderation Queue'}
          </button>
        </form>
      )}
    </Dialog>
  );
}
