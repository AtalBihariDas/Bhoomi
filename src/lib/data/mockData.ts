// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// In-Memory User Records & Initial Empty Marketplace State
// ==============================================================================

import {
  UserProfile,
  Property,
  PropertyVersion,
  Inquiry,
  PropertyReport,
  AuditLog,
} from '@/types';

export const INITIAL_USERS: UserProfile[] = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    email: 'admin@example.com',
    full_name: 'Vikramaditya Sharma',
    phone: '+12025550100',
    phone_verified: true,
    role: 'admin',
    seller_type: 'owner',
    bio: 'Platform Principal Administrator',
    is_suspended: false,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    email: 'moderator@example.com',
    full_name: 'Priya Nambiar',
    phone: '+12025550101',
    phone_verified: true,
    role: 'moderator',
    seller_type: 'owner',
    bio: 'Senior Listing Compliance Lead',
    is_suspended: false,
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '00000000-0000-0000-0000-000000000003',
    email: 'owner@example.com',
    full_name: 'Rajesh K. Mehta',
    phone: '+12025550102',
    phone_verified: true,
    role: 'owner',
    seller_type: 'owner',
    bio: 'Individual property owner in Mumbai and Pune.',
    is_suspended: false,
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '00000000-0000-0000-0000-000000000004',
    email: 'agent@example.com',
    full_name: 'Ananya Deshmukh',
    phone: '+12025550103',
    phone_verified: true,
    role: 'agent',
    seller_type: 'agent',
    bio: 'Certified RERA Real Estate Consultant covering Bengaluru & Hyderabad.',
    is_suspended: false,
    created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '00000000-0000-0000-0000-000000000005',
    email: 'visitor@example.com',
    full_name: 'Demo Visitor',
    phone: '+12025550104',
    phone_verified: false,
    role: 'registered',
    seller_type: 'owner',
    bio: 'New user account, pending phone verification.',
    is_suspended: false,
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

// All pre-existing listed real estates are removed as requested.
// Real listings will now be added dynamically by users/listers through the listing wizard!
export const INITIAL_PROPERTIES: Property[] = [];

export const INITIAL_INQUIRIES: Inquiry[] = [];

export const INITIAL_VERSIONS: PropertyVersion[] = [];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'aud-init',
    actor_id: '00000000-0000-0000-0000-000000000001',
    actor_name: 'Vikramaditya Sharma (Admin)',
    action: 'PLATFORM_INITIALIZED',
    entity_type: 'system',
    details: {
      message: 'Pan-India Real Estate Exchange initialized with clean inventory.',
    },
    created_at: new Date().toISOString(),
  },
];

export const INITIAL_REPORTS: PropertyReport[] = [];
