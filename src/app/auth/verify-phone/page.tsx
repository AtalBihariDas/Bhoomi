'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Mandatory Indian Phone OTP Verification Page
// ==============================================================================

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/context';
import { ShieldCheck, Phone, CheckCircle2, AlertCircle, Clock, ArrowRight } from 'lucide-react';
import { isValidIndianMobile, normalizeIndianPhone } from '@/lib/formatters';

export default function VerifyPhonePage() {
  const router = useRouter();
  const { user, updateUserPhoneVerification } = useAuth();

  const [phone, setPhone] = useState(user?.phone?.replace('+91', '') || '9820011223');
  const [otpCode, setOtpCode] = useState('');
  const [step, setStep] = useState<'input' | 'verify'>('input');
  const [cooldown, setCooldown] = useState(0);
  const [devHint, setDevHint] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Countdown timer for resend cooldown
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (cooldown > 0) {
      timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setDevHint(null);

    const normalized = normalizeIndianPhone(phone);
    if (!isValidIndianMobile(normalized)) {
      setErrorMessage('Please enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch('/api/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normalized, userId: user?.id }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to dispatch verification OTP.');
      }

      setStep('verify');
      setCooldown(data.cooldownSeconds || 60);
      if (data.devHint) {
        setDevHint(data.devHint);
      }
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (otpCode.length < 6) {
      setErrorMessage('Please enter the full 6-digit OTP code.');
      return;
    }

    setIsLoading(true);

    try {
      const normalized = normalizeIndianPhone(phone);
      const res = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: normalized,
          otp: otpCode,
          userId: user?.id,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'OTP verification failed.');
      }

      setSuccessMessage('Phone number verified successfully!');
      updateUserPhoneVerification(normalized);

      setTimeout(() => {
        router.push('/dashboard');
      }, 1200);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-2xl p-5 sm:p-8 border border-[var(--border)] shadow-[var(--shadow)] space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto shadow-sm">
            <ShieldCheck className="w-6 h-6 text-emerald-700" />
          </div>
          <h1 className="text-2xl font-black text-stone-900 tracking-tight">
            Phone Verification
          </h1>
          <p className="text-xs text-stone-500">
            Mandatory for property listers to ensure clean and verified marketplace listings across India.
          </p>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* DEV HINT NOTICE */}
        {devHint && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-mono font-bold">
            {devHint}
          </div>
        )}

        {step === 'input' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label htmlFor="verify-phone-number" className="block text-sm font-medium text-stone-700 mb-1">
                Indian Mobile Number
              </label>
              <div className="flex rounded-xl border border-stone-200 overflow-hidden focus-within:ring-2 focus-within:ring-brand-700">
                <span className="bg-stone-100 px-3 py-3 text-xs font-bold text-stone-700 border-r border-stone-200 flex items-center">
                  +91
                </span>
                <input
                  id="verify-phone-number"
                  autoComplete="tel-national"
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="98XXXXXXXX"
                  className="w-full text-xs p-3 font-semibold text-stone-900 focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                The local demo displays the verification code on this page.
              </p>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="ui-button ui-button-primary w-full"
            >
              <span>{isLoading ? 'Dispatching OTP...' : 'Send Verification OTP'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="verify-phone-code" className="text-sm font-medium text-stone-700">Verification code</label>
                <button
                  type="button"
                  onClick={() => setStep('input')}
                  className="text-[11px] text-brand-800 font-bold hover:underline"
                >
                  Change Number
                </button>
              </div>
              <input
                id="verify-phone-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="123456"
                className="w-full text-center text-xl font-mono font-black tracking-widest p-3 rounded-xl border border-stone-300 text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-700"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="ui-button ui-button-primary w-full"
            >
              {isLoading ? 'Verifying...' : 'Verify OTP & Confirm Identity'}
            </button>

            <div className="text-center pt-2">
              {cooldown > 0 ? (
                <span className="text-[11px] text-slate-600 font-medium flex items-center justify-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Resend code in {cooldown}s
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleRequestOtp}
                  className="text-xs font-bold text-brand-800 hover:underline"
                >
                  Resend OTP Code
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
