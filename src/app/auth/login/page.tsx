'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Authentication Page (Google OAuth & Quick Persona Switcher)
// ==============================================================================

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/context';
import { Building2, CheckCircle2, ShieldCheck, Mail } from 'lucide-react';
import Link from 'next/link';

export default function LoginPage() {
  const router = useRouter();
  const { user, signInWithGoogle, signInWithEmail, switchPersona, isLoading } = useAuth();
  const [email, setEmail] = useState('');

  const handleGoogleLogin = async () => {
    await signInWithGoogle();
    router.push('/dashboard');
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    await signInWithEmail(email);
    router.push('/dashboard');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-stone-200 shadow-xl space-y-6">
        {/* Logo */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-brand-800 text-white flex items-center justify-center mx-auto shadow-md">
            <Building2 className="w-6 h-6 text-emerald-400" />
          </div>
          <h1 className="text-2xl font-black text-stone-900 tracking-tight">Sign in to Bhoomi</h1>
          <p className="text-xs text-stone-500">
            India&apos;s verified real estate exchange for buyers, owners &amp; RERA agents
          </p>
        </div>

        {/* 1. Continue with Google */}
        <button
          onClick={handleGoogleLogin}
          disabled={isLoading}
          className="w-full py-3.5 px-4 bg-white hover:bg-stone-50 border-2 border-stone-200 hover:border-stone-300 rounded-2xl text-xs font-bold text-stone-700 transition flex items-center justify-center gap-3 shadow-sm"
        >
          {/* Google Color SVG Icon */}
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="relative flex items-center justify-center">
          <div className="border-t border-stone-200 w-full" />
          <span className="bg-white px-3 text-[11px] font-bold text-stone-400 uppercase tracking-wider">
            or email
          </span>
        </div>

        {/* 2. Email Sign In */}
        <form onSubmit={handleEmailLogin} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. yourname@domain.in"
              className="w-full text-xs p-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-brand-700"
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 bg-brand-800 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
          >
            Sign in with Email
          </button>
        </form>

        {/* 3. 1-Click Evaluation Personas */}
        <div className="pt-4 border-t border-stone-100 space-y-2">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block text-center">
            Instant Demo Sign-In
          </span>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => {
                switchPersona('owner');
                router.push('/dashboard');
              }}
              className="p-2.5 rounded-xl border border-stone-200 hover:bg-brand-50 hover:border-brand-700 font-bold text-stone-700 text-left transition"
            >
              <div className="text-brand-800">Verified Owner</div>
              <div className="text-[10px] text-stone-400 font-normal">Rajesh K. Mehta</div>
            </button>

            <button
              onClick={() => {
                switchPersona('agent');
                router.push('/dashboard');
              }}
              className="p-2.5 rounded-xl border border-stone-200 hover:bg-brand-50 hover:border-brand-700 font-bold text-stone-700 text-left transition"
            >
              <div className="text-brand-800">RERA Agent</div>
              <div className="text-[10px] text-stone-400 font-normal">Ananya Deshmukh</div>
            </button>

            <button
              onClick={() => {
                switchPersona('moderator');
                router.push('/admin');
              }}
              className="p-2.5 rounded-xl border border-stone-200 hover:bg-purple-50 hover:border-purple-600 font-bold text-purple-900 text-left transition"
            >
              <div>Moderator</div>
              <div className="text-[10px] text-stone-400 font-normal">Priya Nambiar</div>
            </button>

            <button
              onClick={() => {
                switchPersona('admin');
                router.push('/admin');
              }}
              className="p-2.5 rounded-xl border border-stone-200 hover:bg-purple-50 hover:border-purple-600 font-bold text-purple-900 text-left transition"
            >
              <div>Administrator</div>
              <div className="text-[10px] text-stone-400 font-normal">Vikramaditya Sharma</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
