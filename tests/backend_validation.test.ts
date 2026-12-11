import { describe, expect, it } from 'vitest';
import { listingInput, searchInput, phone } from '@/lib/api/validation';
import { safeReturnPath } from '@/lib/auth/paths';

const listing = {
  title:'Pune apartment',description:'Two bedrooms near the park',transaction_type:'rent',
  property_category:'apartment',seller_type:'owner',price:20000,status:'pending_review',
  location:{state:'Maharashtra',city:'Pune',locality:'Aundh',pin_code:'411007',latitude:18.56,longitude:73.82},
  attributes:{carpet_area:850,area_unit:'sq_ft'},
};

describe('listing and search validation', () => {
  it('discards actor and moderation fields supplied by the client', () => {
    const parsed = listingInput.parse({...listing,lister_id:'other',is_verified:true,role:'admin'});
    expect(parsed).not.toHaveProperty('lister_id');
    expect(parsed).not.toHaveProperty('is_verified');
    expect(parsed).not.toHaveProperty('role');
  });
  it('rejects publishing from the listing create endpoint', () => {
    expect(listingInput.safeParse({...listing,status:'published'}).success).toBe(false);
  });
  it('rejects invalid coordinates and unsupported image URLs', () => {
    expect(listingInput.safeParse({...listing,location:{...listing.location,latitude:99}}).success).toBe(false);
    expect(listingInput.safeParse({...listing,media:[{url:'https://example.org/image.png'}]}).success).toBe(false);
  });
  it('validates search range and page limits', () => {
    expect(searchInput.safeParse({limit:101}).success).toBe(false);
    expect(searchInput.safeParse({north:20,west:12}).success).toBe(false);
    expect(searchInput.safeParse({minPrice:10,maxPrice:9}).success).toBe(false);
    expect(searchInput.parse({bedrooms:'1,2'}).bedrooms).toBe('1,2');
  });
  it('allows only normalized international phone values when shared', () => {
    expect(phone.safeParse('+919876543210').success).toBe(true);
    expect(phone.safeParse('123456').success).toBe(false);
  });
});

describe('OAuth return target', () => {
  it.each(['https://example.net','//example.net','/\\example.net','/\t/example.net'])( 'rejects unsafe target %s', (target) => {
    expect(safeReturnPath(target)).toBe('/properties');
  });
  it('preserves the local path and query', () => {
    expect(safeReturnPath('/properties?type=rent')).toBe('/properties?type=rent');
  });
});
