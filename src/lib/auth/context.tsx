'use client';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Client Authentication Context & Role Management
// ==============================================================================

import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, UserRole } from '@/types';
import { INITIAL_USERS } from '../data/mockData';

interface AuthContextType {
  user: UserProfile | null;
  isLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  switchPersona: (role: UserRole | 'unverified') => void;
  updateUserPhoneVerification: (phone: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Default demo user: Rajesh K. Mehta (Verified Owner)
  const [user, setUser] = useState<UserProfile | null>(INITIAL_USERS[2]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Check local storage for persistent testing session
    const storedUserId = localStorage.getItem('bhoomi_active_user_id');
    if (storedUserId) {
      const match = INITIAL_USERS.find((u) => u.id === storedUserId);
      if (match) setUser(match);
    }
  }, []);

  const signInWithGoogle = async () => {
    setIsLoading(true);
    // In production, triggers Supabase auth: supabase.auth.signInWithOAuth({ provider: 'google' })
    // For demo/dev mode:
    setTimeout(() => {
      const googleUser = INITIAL_USERS[2]; // Rajesh K. Mehta
      setUser(googleUser);
      localStorage.setItem('bhoomi_active_user_id', googleUser.id);
      setIsLoading(false);
    }, 600);
  };

  const signInWithEmail = async (email: string) => {
    setIsLoading(true);
    setTimeout(() => {
      const found = INITIAL_USERS.find((u) => u.email.toLowerCase() === email.toLowerCase()) || {
        id: `user-${Date.now()}`,
        email,
        full_name: email.split('@')[0],
        phone_verified: false,
        role: 'registered' as UserRole,
        seller_type: 'owner' as const,
        is_suspended: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setUser(found);
      localStorage.setItem('bhoomi_active_user_id', found.id);
      setIsLoading(false);
    }, 400);
  };

  const signOut = async () => {
    setUser(null);
    localStorage.removeItem('bhoomi_active_user_id');
  };

  const switchPersona = (persona: UserRole | 'unverified') => {
    let target: UserProfile;
    if (persona === 'admin') {
      target = INITIAL_USERS[0]; // Vikramaditya Sharma (Admin)
    } else if (persona === 'moderator') {
      target = INITIAL_USERS[1]; // Priya Nambiar (Moderator)
    } else if (persona === 'owner') {
      target = INITIAL_USERS[2]; // Rajesh K. Mehta (Verified Owner)
    } else if (persona === 'agent') {
      target = INITIAL_USERS[3]; // Ananya Deshmukh (Agent)
    } else if (persona === 'unverified') {
      target = INITIAL_USERS[4]; // Sunil Sharma (Unverified Owner)
    } else {
      target = INITIAL_USERS[4];
    }

    setUser(target);
    localStorage.setItem('bhoomi_active_user_id', target.id);
  };

  const updateUserPhoneVerification = (phone: string) => {
    if (!user) return;
    const updated: UserProfile = {
      ...user,
      phone,
      phone_verified: true,
      updated_at: new Date().toISOString(),
    };
    setUser(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        signInWithGoogle,
        signInWithEmail,
        signOut,
        switchPersona,
        updateUserPhoneVerification,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
