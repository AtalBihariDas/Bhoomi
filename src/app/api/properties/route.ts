import { NextRequest, NextResponse } from 'next/server';
import { PropertyRepository } from '@/lib/data/repository';
import { SearchFilterState, TransactionType, PropertyCategory, FurnishingStatus, SellerType } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const query = searchParams.get('query') || undefined;
    const city = searchParams.get('city') || undefined;
    const state = searchParams.get('state') || undefined;
    const locality = searchParams.get('locality') || undefined;
    const transaction_type = (searchParams.get('type') as TransactionType) || undefined;
    const category = (searchParams.get('category') as PropertyCategory) || undefined;
    const min_price = searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined;
    const max_price = searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined;
    const is_verified_only = searchParams.get('verified') === 'true';
    const sort_by = (searchParams.get('sort') as any) || 'newest';
    const page = searchParams.get('page') ? Number(searchParams.get('page')) : 1;
    const limit = searchParams.get('limit') ? Number(searchParams.get('limit')) : 24;

    // Parse bedrooms comma list (e.g. "1,2,3")
    const bedroomsParam = searchParams.get('bedrooms');
    const bedrooms = bedroomsParam ? bedroomsParam.split(',').map(Number) : undefined;

    // Parse furnishing
    const furnParam = searchParams.get('furnishing');
    const furnishing = furnParam ? (furnParam.split(',') as FurnishingStatus[]) : undefined;

    // Parse seller type
    const sellerParam = searchParams.get('sellerType');
    const seller_type = sellerParam ? (sellerParam.split(',') as SellerType[]) : undefined;

    // Parse Bounding Box parameters (north, south, east, west)
    let bounds = undefined;
    const north = searchParams.get('north');
    const south = searchParams.get('south');
    const east = searchParams.get('east');
    const west = searchParams.get('west');
    if (north && south && east && west) {
      bounds = {
        north: Number(north),
        south: Number(south),
        east: Number(east),
        west: Number(west),
      };
    }

    const filters: SearchFilterState = {
      query,
      city,
      state,
      locality,
      transaction_type,
      category,
      min_price,
      max_price,
      bedrooms,
      furnishing,
      seller_type,
      is_verified_only,
      bounds,
      sort_by,
      page,
      limit,
    };

    const results = PropertyRepository.search(filters);

    return NextResponse.json({
      success: true,
      data: results.properties,
      total: results.total,
      page,
      limit,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to search properties' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const actorId = request.headers.get('x-user-id') || body.lister_id;

    if (!actorId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Missing authenticated user id.' },
        { status: 401 }
      );
    }

    // Validation: Title & Price must be positive
    if (!body.title || typeof body.title !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Property title is required.' },
        { status: 400 }
      );
    }

    if (body.price === undefined || body.price < 0) {
      return NextResponse.json(
        { success: false, error: 'Price must be a valid positive amount.' },
        { status: 400 }
      );
    }

    const createdProperty = PropertyRepository.create(body, actorId);

    return NextResponse.json({
      success: true,
      data: createdProperty,
      message:
        createdProperty.status === 'pending_review'
          ? 'Listing submitted successfully for moderation review.'
          : 'Draft listing saved successfully.',
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create listing' },
      { status: 500 }
    );
  }
}
