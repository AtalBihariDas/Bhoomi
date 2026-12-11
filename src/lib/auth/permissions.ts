// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Role-Based Access Control (RBAC) & Permission Evaluators
// ==============================================================================

import { UserProfile, UserRole, Property } from '@/types';

export const Permissions = {
  canPublishListing(user: UserProfile | null): boolean {
    if (!user) return false;
    if (user.is_suspended) return false;
    // Mandatory phone verification check before publishing!
    return user.phone_verified === true;
  },

  canEditListing(user: UserProfile | null, property: Property): boolean {
    if (!user) return false;
    if (user.is_suspended) return false;
    if (user.role === 'admin' || user.role === 'moderator') return true;
    return property.lister_id === user.id;
  },

  canModerateListings(user: UserProfile | null): boolean {
    if (!user) return false;
    if (user.is_suspended) return false;
    return user.role === 'admin' || user.role === 'moderator';
  },

  canManageUsers(user: UserProfile | null): boolean {
    if (!user) return false;
    if (user.is_suspended) return false;
    return user.role === 'admin';
  },

  canViewAuditLogs(user: UserProfile | null): boolean {
    if (!user) return false;
    if (user.is_suspended) return false;
    return user.role === 'admin' || user.role === 'moderator';
  },
};
