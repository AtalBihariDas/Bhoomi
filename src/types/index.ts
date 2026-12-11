import type { AreaConvention, AreaUnit } from '@/features/calculators/area';
export type { AreaConvention, AreaUnit } from '@/features/calculators/area';

// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// TypeScript Type Definitions
// ==============================================================================

export type UserRole = 'visitor' | 'registered' | 'owner' | 'agent' | 'moderator' | 'admin';
export type SellerType = 'owner' | 'agent' | 'builder';
export type TransactionType = 'buy' | 'rent' | 'lease' | 'pg';

export type PropertyCategory =
  | 'apartment'
  | 'villa'
  | 'builder_floor'
  | 'penthouse'
  | 'studio'
  | 'plot_land'
  | 'commercial_office'
  | 'commercial_shop'
  | 'commercial_showroom'
  | 'commercial_warehouse'
  | 'commercial_land'
  | 'industrial_shed'
  | 'project';

export type ListingStatus =
  | 'draft'
  | 'pending_review'
  | 'changes_requested'
  | 'published'
  | 'rejected'
  | 'paused'
  | 'sold'
  | 'rented'
  | 'archived';

export type FurnishingStatus = 'unfurnished' | 'semi_furnished' | 'fully_furnished';
export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';
export type InquiryStatus = 'new' | 'viewed' | 'contacted' | 'scheduled' | 'closed' | 'spam';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  avatar_url?: string;
  role: UserRole;
  seller_type: SellerType;
  bio?: string;
  is_suspended: boolean;
  suspension_reason?: string;
  created_at: string;
  updated_at: string;
}

export interface AgentProfile {
  id: string;
  profile_id: string;
  agency_id?: string;
  rera_number?: string;
  rera_state?: string;
  experience_years: number;
  operating_cities: string[];
  verified_status: VerificationStatus;
  verified_at?: string;
  agency_name?: string;
}

export interface Agency {
  id: string;
  name: string;
  registration_number?: string;
  logo_url?: string;
  address?: string;
  city: string;
  state: string;
  contact_phone?: string;
  contact_email?: string;
  website?: string;
  is_verified: boolean;
}

export interface PropertyProject {
  id: string;
  name: string;
  developer_name: string;
  rera_id?: string;
  launch_date?: string;
  possession_date?: string;
  total_units?: number;
  total_towers?: number;
  project_area_acres?: number;
  description?: string;
  cover_image_url?: string;
  brochure_url?: string;
}

export interface PropertyLocation {
  id: string;
  property_id: string;
  state: string;
  city: string;
  locality: string;
  sub_locality?: string;
  project_society_name?: string;
  pin_code: string;
  landmark?: string;
  address_line: string;
  latitude: number;
  longitude: number;
  approx_latitude: number;
  approx_longitude: number;
  hide_exact_address: boolean;
}

export interface PropertyAttributes {
  id: string;
  property_id: string;
  bedrooms?: number;
  bathrooms?: number;
  balconies?: number;
  carpet_area: number;
  measurement_type?: 'carpet' | 'built_up' | 'super_built_up' | 'land';
  regional_convention?: AreaConvention;
  normalized_area_sqm?: number;
  super_built_up_area?: number;
  area_unit: AreaUnit;
  furnishing_status: FurnishingStatus;
  floor_number?: number;
  total_floors?: number;
  facing?: string;
  age_of_property?: string;
  available_from?: string;
  rera_id?: string;
  amenities: string[];
  utilities: string[];
}

export interface PropertyMedia {
  id: string;
  property_id: string;
  media_type: 'image' | 'video' | 'floor_plan' | 'document';
  url: string;
  thumbnail_url?: string;
  caption?: string;
  sort_order: number;
  is_cover: boolean;
}

export interface Property {
  id: string;
  lister_id?: string;
  project_id?: string;
  title: string;
  slug: string;
  description: string;
  transaction_type: TransactionType;
  property_category: PropertyCategory;
  subtype?: string;
  rental_frequency?: 'day' | 'week' | 'month' | 'year';
  expires_at?: string;
  seller_type: SellerType;
  price: number;
  currency: string;
  maintenance_charge?: number;
  security_deposit?: number;
  is_negotiable: boolean;
  status: ListingStatus;
  moderation_notes?: string;
  is_featured: boolean;
  is_verified: boolean;
  views_count: number;
  submitted_at?: string;
  published_at?: string;
  created_at: string;
  updated_at: string;

  // Joined relations
  location?: PropertyLocation;
  attributes?: PropertyAttributes;
  media?: PropertyMedia[];
  lister?: UserProfile;
  project?: PropertyProject;
}

export interface PropertyVersion {
  id: string;
  property_id: string;
  version_number: number;
  actor_id: string;
  actor_name?: string;
  change_reason?: string;
  snapshot: Partial<Property>;
  created_at: string;
}

export interface Inquiry {
  id: string;
  property_id: string;
  sender_id?: string;
  sender_name: string;
  sender_email?: string;
  conversation_id?: string;
  sender_phone: string;
  message: string;
  scheduled_date?: string;
  status: InquiryStatus;
  created_at: string;
  updated_at: string;

  // Joined relations
  property?: Pick<Property, 'id' | 'title' | 'price' | 'transaction_type'>;
}

export interface PropertyReport {
  id: string;
  property_id: string;
  reporter_id?: string;
  reason: string;
  details?: string;
  status: 'pending' | 'investigated' | 'resolved' | 'dismissed';
  resolution_notes?: string;
  created_at: string;
  resolved_at?: string;
  property?: Pick<Property, 'id' | 'title'>;
}

export interface AuditLog {
  id: string;
  actor_id?: string;
  actor_name?: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  details: Record<string, any>;
  ip_address?: string;
  created_at: string;
}

export interface SearchFilterState {
  query?: string;
  city?: string;
  state?: string;
  locality?: string;
  pin_code?: string;
  transaction_type?: TransactionType | 'all';
  category?: PropertyCategory | 'all';
  min_price?: number;
  max_price?: number;
  max_monthly_rent?: number;
  min_area?: number;
  max_area?: number;
  max_deposit?: number;
  bedrooms?: number[];
  bathrooms?: number[];
  furnishing?: FurnishingStatus[];
  seller_type?: SellerType[];
  amenities?: string[];
  is_verified_only?: boolean;
  is_negotiable_only?: boolean;
  is_student_only?: boolean;
  college_lat?: number;
  college_lng?: number;
  max_distance_km?: number;
  bounds?: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  sort_by?: 'newest' | 'price_asc' | 'price_desc' | 'area_desc' | 'relevance';
  page?: number;
  limit?: number;
}
