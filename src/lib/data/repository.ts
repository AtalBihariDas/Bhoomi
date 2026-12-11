// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Unified Data Repository Layer
// ==============================================================================

import {
  Property,
  SearchFilterState,
  UserProfile,
  Inquiry,
  PropertyVersion,
  AuditLog,
  PropertyReport,
  ListingStatus,
} from '@/types';
import {
  INITIAL_PROPERTIES,
  INITIAL_USERS,
  INITIAL_INQUIRIES,
  INITIAL_VERSIONS,
  INITIAL_AUDIT_LOGS,
  INITIAL_REPORTS,
} from './mockData';

// Global in-memory cache preserved across API requests during server execution
declare global {
  var __bhoomi_properties: Property[] | undefined;
  var __bhoomi_users: UserProfile[] | undefined;
  var __bhoomi_inquiries: Inquiry[] | undefined;
  var __bhoomi_versions: PropertyVersion[] | undefined;
  var __bhoomi_audit_logs: AuditLog[] | undefined;
  var __bhoomi_reports: PropertyReport[] | undefined;
  var __bhoomi_favorites: Record<string, string[]> | undefined; // userId -> propertyIds[]
}

globalThis.__bhoomi_properties = [...INITIAL_PROPERTIES];
globalThis.__bhoomi_inquiries = [...INITIAL_INQUIRIES];
globalThis.__bhoomi_versions = [...INITIAL_VERSIONS];
globalThis.__bhoomi_reports = [...INITIAL_REPORTS];

if (!globalThis.__bhoomi_users) {
  globalThis.__bhoomi_users = [...INITIAL_USERS];
}
if (!globalThis.__bhoomi_audit_logs) {
  globalThis.__bhoomi_audit_logs = [...INITIAL_AUDIT_LOGS];
}
if (!globalThis.__bhoomi_favorites) {
  globalThis.__bhoomi_favorites = {};
}

export class PropertyRepository {
  /**
   * Search properties with multiple filters, spatial bounds, and sorting
   */
  static search(filters: SearchFilterState = {}): { properties: Property[]; total: number } {
    let list = globalThis.__bhoomi_properties || [];

    // Filter by published status for public discovery
    list = list.filter((p) => p.status === 'published');

    // Query text match (title, description, locality, city)
    if (filters.query && filters.query.trim()) {
      const q = filters.query.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.location?.city.toLowerCase().includes(q) ||
          p.location?.locality.toLowerCase().includes(q) ||
          p.location?.state.toLowerCase().includes(q) ||
          p.location?.pin_code.includes(q)
      );
    }

    // City
    if (filters.city && filters.city !== 'all') {
      const c = filters.city.toLowerCase();
      list = list.filter((p) => p.location?.city.toLowerCase() === c);
    }

    // State
    if (filters.state) {
      const s = filters.state.toLowerCase();
      list = list.filter((p) => p.location?.state.toLowerCase() === s);
    }

    // Locality
    if (filters.locality) {
      const l = filters.locality.toLowerCase();
      list = list.filter((p) => p.location?.locality.toLowerCase().includes(l));
    }

    // Transaction Type
    if (filters.transaction_type && filters.transaction_type !== 'all') {
      list = list.filter((p) => p.transaction_type === filters.transaction_type);
    }

    // Property Category
    if (filters.category && filters.category !== 'all') {
      list = list.filter((p) => p.property_category === filters.category);
    }

    // Price range
    if (filters.min_price !== undefined && filters.min_price > 0) {
      list = list.filter((p) => p.price >= (filters.min_price ?? 0));
    }
    if (filters.max_price !== undefined && filters.max_price > 0) {
      list = list.filter((p) => p.price <= (filters.max_price ?? Infinity));
    }

    // Bedrooms
    if (filters.bedrooms && filters.bedrooms.length > 0) {
      list = list.filter((p) => {
        const beds = p.attributes?.bedrooms ?? 0;
        return filters.bedrooms!.includes(beds);
      });
    }

    // Furnishing
    if (filters.furnishing && filters.furnishing.length > 0) {
      list = list.filter((p) => {
        const furn = p.attributes?.furnishing_status;
        return furn && filters.furnishing!.includes(furn);
      });
    }

    // Seller type
    if (filters.seller_type && filters.seller_type.length > 0) {
      list = list.filter((p) => filters.seller_type!.includes(p.seller_type));
    }

    // Verified only
    if (filters.is_verified_only) {
      list = list.filter((p) => p.is_verified);
    }

    // Geographic Bounding Box (Viewport search)
    if (filters.bounds) {
      const { north, south, east, west } = filters.bounds;
      list = list.filter((p) => {
        const lat = p.location?.latitude;
        const lng = p.location?.longitude;
        if (lat === undefined || lng === undefined) return false;
        return lat <= north && lat >= south && lng <= east && lng >= west;
      });
    }

    // Sorting
    const sort = filters.sort_by || 'newest';
    if (sort === 'price_asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sort === 'price_desc') {
      list.sort((a, b) => b.price - a.price);
    } else {
      // Default: newest
      list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    const total = list.length;
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const start = (page - 1) * limit;
    const paginated = list.slice(start, start + limit);

    return { properties: paginated, total };
  }

  /**
   * Get property by ID or slug
   */
  static getById(idOrSlug: string): Property | null {
    const list = globalThis.__bhoomi_properties || [];
    const item = list.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
    if (!item) return null;

    // Attach lister profile
    const users = globalThis.__bhoomi_users || [];
    const lister = users.find((u) => u.id === item.lister_id);
    return { ...item, lister };
  }

  /**
   * Get all listings belonging to a specific lister (including drafts, pending, etc.)
   */
  static getByListerId(listerId: string): Property[] {
    const list = globalThis.__bhoomi_properties || [];
    return list.filter((p) => p.lister_id === listerId);
  }

  /**
   * Get listings pending review for admin/moderator queue
   */
  static getPendingReview(): Property[] {
    const list = globalThis.__bhoomi_properties || [];
    const users = globalThis.__bhoomi_users || [];
    return list
      .filter((p) => p.status === 'pending_review')
      .map((p) => ({
        ...p,
        lister: users.find((u) => u.id === p.lister_id),
      }));
  }

  /**
   * Create new property listing
   */
  static create(propertyData: Partial<Property>, actorId: string): Property {
    const id = propertyData.id || `prop-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const newProp: Property = {
      id,
      lister_id: actorId,
      title: propertyData.title || 'Untitled Property',
      slug: (propertyData.title || 'property')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '') + `-${id.slice(-6)}`,
      description: propertyData.description || '',
      transaction_type: propertyData.transaction_type || 'buy',
      property_category: propertyData.property_category || 'apartment',
      seller_type: propertyData.seller_type || 'owner',
      price: propertyData.price || 0,
      currency: 'INR',
      maintenance_charge: propertyData.maintenance_charge || 0,
      security_deposit: propertyData.security_deposit || 0,
      is_negotiable: propertyData.is_negotiable || false,
      status: propertyData.status || 'draft',
      is_featured: false,
      is_verified: false,
      views_count: 0,
      submitted_at: propertyData.status === 'pending_review' ? now : undefined,
      created_at: now,
      updated_at: now,
      location: propertyData.location
        ? {
            ...propertyData.location,
            id: propertyData.location.id || `loc-${Date.now()}`,
            property_id: id,
            approx_latitude: propertyData.location.latitude + (Math.random() * 0.002 - 0.001),
            approx_longitude: propertyData.location.longitude + (Math.random() * 0.002 - 0.001),
            hide_exact_address: propertyData.location.hide_exact_address ?? true,
          }
        : undefined,
      attributes: propertyData.attributes
        ? {
            ...propertyData.attributes,
            id: propertyData.attributes.id || `attr-${Date.now()}`,
            property_id: id,
          }
        : undefined,
      media: propertyData.media || [],
    };

    if (!globalThis.__bhoomi_properties) globalThis.__bhoomi_properties = [];
    globalThis.__bhoomi_properties.unshift(newProp);

    // Record Version 1 Snapshot
    this.createVersionSnapshot(id, actorId, 'Initial listing creation', newProp);

    return newProp;
  }

  /**
   * Update existing property & preserve historical version snapshot
   */
  static update(
    id: string,
    updates: Partial<Property>,
    actorId: string,
    reason: string = 'Property details updated'
  ): Property | null {
    const list = globalThis.__bhoomi_properties || [];
    const index = list.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const current = list[index];

    // Authorization check: only lister or admin/moderator can update
    const users = globalThis.__bhoomi_users || [];
    const actor = users.find((u) => u.id === actorId);
    const isStaff = actor?.role === 'admin' || actor?.role === 'moderator';

    if (current.lister_id !== actorId && !isStaff) {
      throw new Error('Unauthorized: You cannot modify another user’s property listing.');
    }

    // Ordinary lister CANNOT set verified or featured or self-approve
    if (!isStaff) {
      delete updates.is_verified;
      delete updates.is_featured;
      if (updates.status === 'published' && current.status !== 'published') {
        throw new Error('Unauthorized: Listers cannot self-approve listings into published state.');
      }
    }

    const updated: Property = {
      ...current,
      ...updates,
      updated_at: new Date().toISOString(),
      location: updates.location ? { ...current.location, ...updates.location } : current.location,
      attributes: updates.attributes ? { ...current.attributes, ...updates.attributes } : current.attributes,
      media: updates.media || current.media,
    };

    list[index] = updated;

    // Create immutable historical version snapshot
    this.createVersionSnapshot(id, actorId, reason, updated);

    return updated;
  }

  /**
   * Version History Creation
   */
  static createVersionSnapshot(
    propertyId: string,
    actorId: string,
    changeReason: string,
    snapshot: Partial<Property>
  ): PropertyVersion {
    const versions = globalThis.__bhoomi_versions || [];
    const currentVersions = versions.filter((v) => v.property_id === propertyId);
    const nextVersionNumber = currentVersions.length + 1;

    const users = globalThis.__bhoomi_users || [];
    const actor = users.find((u) => u.id === actorId);

    const versionRecord: PropertyVersion = {
      id: `ver-${Date.now()}-${nextVersionNumber}`,
      property_id: propertyId,
      version_number: nextVersionNumber,
      actor_id: actorId,
      actor_name: actor?.full_name || 'System User',
      change_reason: changeReason,
      snapshot: {
        title: snapshot.title,
        price: snapshot.price,
        status: snapshot.status,
        description: snapshot.description,
        transaction_type: snapshot.transaction_type,
        location: snapshot.location,
        attributes: snapshot.attributes,
      },
      created_at: new Date().toISOString(),
    };

    versions.unshift(versionRecord);
    return versionRecord;
  }

  /**
   * Get version history for a property
   */
  static getVersions(propertyId: string): PropertyVersion[] {
    const versions = globalThis.__bhoomi_versions || [];
    return versions.filter((v) => v.property_id === propertyId);
  }

  /**
   * Moderation action: Approve, Reject, or Request Changes
   */
  static moderate(
    propertyId: string,
    reviewerId: string,
    decision: 'published' | 'rejected' | 'changes_requested',
    notes: string
  ): Property {
    const list = globalThis.__bhoomi_properties || [];
    const prop = list.find((p) => p.id === propertyId);
    if (!prop) throw new Error('Property not found');

    const users = globalThis.__bhoomi_users || [];
    const reviewer = users.find((u) => u.id === reviewerId);
    if (reviewer?.role !== 'admin' && reviewer?.role !== 'moderator') {
      throw new Error('Unauthorized: Only administrators or moderators can review listings.');
    }

    prop.status = decision;
    prop.moderation_notes = notes;
    prop.updated_at = new Date().toISOString();
    if (decision === 'published') {
      prop.published_at = new Date().toISOString();
      prop.is_verified = true;
    }

    // Append to Audit Log
    AuditRepository.log({
      actor_id: reviewerId,
      actor_name: reviewer.full_name,
      action: `PROPERTY_MODERATION_${decision.toUpperCase()}`,
      entity_type: 'property',
      entity_id: propertyId,
      details: { decision, notes, property_title: prop.title },
    });

    // Create version snapshot for moderation decision
    this.createVersionSnapshot(
      propertyId,
      reviewerId,
      `Moderation review decision: ${decision}. Notes: ${notes}`,
      prop
    );

    return prop;
  }

  /**
   * Duplicate detection: find nearby properties with similar coordinates & price
   */
  static findDuplicates(lat: number, lng: number, price: number, excludePropertyId?: string): Property[] {
    const list = globalThis.__bhoomi_properties || [];
    return list.filter((p) => {
      if (p.id === excludePropertyId) return false;
      if (!p.location) return false;

      // Distance estimation (roughly ~100m is 0.001 degrees)
      const latDiff = Math.abs(p.location.latitude - lat);
      const lngDiff = Math.abs(p.location.longitude - lng);
      const isNearby = latDiff < 0.002 && lngDiff < 0.002;

      // Price band within 20%
      const priceDiff = Math.abs(p.price - price);
      const isPriceSimilar = priceDiff <= price * 0.2;

      return isNearby && isPriceSimilar;
    });
  }
}

export class InquiryRepository {
  static create(inquiryData: Omit<Inquiry, 'id' | 'created_at' | 'updated_at' | 'status'>): Inquiry {
    const id = `inq-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const newInquiry: Inquiry = {
      ...inquiryData,
      id,
      status: 'new',
      created_at: now,
      updated_at: now,
    };

    if (!globalThis.__bhoomi_inquiries) globalThis.__bhoomi_inquiries = [];
    globalThis.__bhoomi_inquiries.unshift(newInquiry);

    return newInquiry;
  }

  static getForLister(listerId: string): Inquiry[] {
    const props = PropertyRepository.getByListerId(listerId);
    const propIds = new Set(props.map((p) => p.id));
    const all = globalThis.__bhoomi_inquiries || [];

    return all
      .filter((inq) => propIds.has(inq.property_id))
      .map((inq) => {
        const p = props.find((pr) => pr.id === inq.property_id);
        return {
          ...inq,
          property: p ? { id: p.id, title: p.title, price: p.price, transaction_type: p.transaction_type } : undefined,
        };
      });
  }

  static updateStatus(inquiryId: string, status: Inquiry['status']): Inquiry | null {
    const list = globalThis.__bhoomi_inquiries || [];
    const item = list.find((i) => i.id === inquiryId);
    if (!item) return null;
    item.status = status;
    item.updated_at = new Date().toISOString();
    return item;
  }
}

export class AuditRepository {
  static log(entry: Omit<AuditLog, 'id' | 'created_at'>): AuditLog {
    const id = `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const logItem: AuditLog = {
      ...entry,
      id,
      created_at: new Date().toISOString(),
    };

    if (!globalThis.__bhoomi_audit_logs) globalThis.__bhoomi_audit_logs = [];
    globalThis.__bhoomi_audit_logs.unshift(logItem);
    return logItem;
  }

  static getAll(): AuditLog[] {
    return globalThis.__bhoomi_audit_logs || [];
  }
}

export class UserRepository {
  static getAll(): UserProfile[] {
    return globalThis.__bhoomi_users || [];
  }

  static getById(id: string): UserProfile | null {
    return (globalThis.__bhoomi_users || []).find((u) => u.id === id) || null;
  }

  static updatePhoneVerification(userId: string, phone: string): UserProfile | null {
    const users = globalThis.__bhoomi_users || [];
    const user = users.find((u) => u.id === userId);
    if (!user) return null;

    user.phone = phone;
    user.phone_verified = true;
    user.updated_at = new Date().toISOString();
    return user;
  }

  static updateRole(userId: string, role: UserProfile['role'], actorId: string): UserProfile | null {
    const users = globalThis.__bhoomi_users || [];
    const actor = users.find((u) => u.id === actorId);
    if (actor?.role !== 'admin') {
      throw new Error('Unauthorized: Only administrators can modify user roles.');
    }

    const user = users.find((u) => u.id === userId);
    if (!user) return null;

    user.role = role;
    user.updated_at = new Date().toISOString();

    AuditRepository.log({
      actor_id: actorId,
      actor_name: actor.full_name,
      action: 'USER_ROLE_CHANGED',
      entity_type: 'user',
      entity_id: userId,
      details: { new_role: role, target_email: user.email },
    });

    return user;
  }

  static toggleSuspension(userId: string, isSuspended: boolean, reason: string, actorId: string): UserProfile | null {
    const users = globalThis.__bhoomi_users || [];
    const actor = users.find((u) => u.id === actorId);
    if (actor?.role !== 'admin') {
      throw new Error('Unauthorized: Only administrators can suspend or restore accounts.');
    }

    const user = users.find((u) => u.id === userId);
    if (!user) return null;

    user.is_suspended = isSuspended;
    user.suspension_reason = isSuspended ? reason : undefined;
    user.updated_at = new Date().toISOString();

    AuditRepository.log({
      actor_id: actorId,
      actor_name: actor.full_name,
      action: isSuspended ? 'USER_SUSPENDED' : 'USER_RESTORED',
      entity_type: 'user',
      entity_id: userId,
      details: { reason, target_email: user.email },
    });

    return user;
  }
}

export class ReportRepository {
  static getAll(): PropertyReport[] {
    return globalThis.__bhoomi_reports || [];
  }

  static create(report: Omit<PropertyReport, 'id' | 'status' | 'created_at'>): PropertyReport {
    const id = `rep-${Date.now()}`;
    const newReport: PropertyReport = {
      ...report,
      id,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    if (!globalThis.__bhoomi_reports) globalThis.__bhoomi_reports = [];
    globalThis.__bhoomi_reports.unshift(newReport);
    return newReport;
  }

  static resolve(id: string, notes: string, resolverId: string): PropertyReport | null {
    const list = globalThis.__bhoomi_reports || [];
    const item = list.find((r) => r.id === id);
    if (!item) return null;
    item.status = 'resolved';
    item.resolution_notes = notes;
    item.resolved_at = new Date().toISOString();
    return item;
  }
}
