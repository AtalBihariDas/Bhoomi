import { describe, it, expect, beforeEach } from 'vitest';
import { PropertyRepository, UserRepository } from '../src/lib/data/repository';
import { Permissions } from '../src/lib/auth/permissions';
import { UserProfile } from '../src/types';

describe('Security & Authorization Boundary Tests', () => {
  const ownerA: UserProfile = {
    id: 'user-owner-a',
    email: 'ownera@example.com',
    full_name: 'Owner A',
    phone: '+919800000001',
    phone_verified: true,
    role: 'owner',
    seller_type: 'owner',
    is_suspended: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const ownerB: UserProfile = {
    id: 'user-owner-b',
    email: 'ownerb@example.com',
    full_name: 'Owner B',
    phone: '+919800000002',
    phone_verified: true,
    role: 'owner',
    seller_type: 'owner',
    is_suspended: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const unverifiedOwner: UserProfile = {
    id: 'user-unverified',
    email: 'unverified@example.com',
    full_name: 'Unverified Lister',
    phone: '+919800000003',
    phone_verified: false,
    role: 'registered',
    seller_type: 'owner',
    is_suspended: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const moderatorUser: UserProfile = {
    id: '00000000-0000-0000-0000-000000000002',
    email: 'moderator@bhoomi.realestate',
    full_name: 'Priya Nambiar',
    phone: '+919876543211',
    phone_verified: true,
    role: 'moderator',
    seller_type: 'owner',
    is_suspended: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  it('prevents unverified users from publishing listings', () => {
    expect(Permissions.canPublishListing(unverifiedOwner)).toBe(false);
    expect(Permissions.canPublishListing(ownerA)).toBe(true);
  });

  it('prohibits Owner B from updating Owner A listing (IDOR Prevention)', () => {
    // Create property under Owner A
    const prop = PropertyRepository.create(
      {
        title: 'Original Property of Owner A',
        price: 5000000,
        status: 'draft',
      },
      ownerA.id
    );

    // Attempt update by Owner B
    expect(() => {
      PropertyRepository.update(prop.id, { title: 'Hacked Title' }, ownerB.id);
    }).toThrow(/Unauthorized/);
  });

  it('prohibits ordinary listers from self-approving their property into published status', () => {
    const prop = PropertyRepository.create(
      {
        title: 'Unreviewed Listing',
        price: 3000000,
        status: 'pending_review',
      },
      ownerA.id
    );

    expect(() => {
      PropertyRepository.update(prop.id, { status: 'published' }, ownerA.id);
    }).toThrow(/cannot self-approve/);
  });

  it('allows authorized moderators to approve pending listings', () => {
    const prop = PropertyRepository.create(
      {
        title: 'Legitimate New Luxury Flat',
        price: 8500000,
        status: 'pending_review',
      },
      ownerA.id
    );

    const approved = PropertyRepository.moderate(
      prop.id,
      moderatorUser.id,
      'published',
      'Verified municipal survey coordinates'
    );

    expect(approved.status).toBe('published');
    expect(approved.is_verified).toBe(true);
  });

  it('preserves an immutable historical snapshot whenever property is edited', () => {
    const prop = PropertyRepository.create(
      {
        title: 'Initial Version Title',
        price: 4500000,
        status: 'draft',
      },
      ownerA.id
    );

    const v1List = PropertyRepository.getVersions(prop.id);
    expect(v1List.length).toBeGreaterThanOrEqual(1);

    // Update property
    PropertyRepository.update(
      prop.id,
      { price: 4800000 },
      ownerA.id,
      'Price adjusted due to market appreciation'
    );

    const v2List = PropertyRepository.getVersions(prop.id);
    expect(v2List.length).toBeGreaterThan(v1List.length);
    expect(v2List[0].change_reason).toContain('Price adjusted');
  });

  it('prohibits non-admin users from escalating roles or suspending accounts', () => {
    expect(() => {
      UserRepository.updateRole(ownerB.id, 'admin', ownerA.id);
    }).toThrow(/Unauthorized/);

    expect(() => {
      UserRepository.toggleSuspension(ownerB.id, true, 'Malicious suspension attempt', ownerA.id);
    }).toThrow(/Unauthorized/);
  });
});
