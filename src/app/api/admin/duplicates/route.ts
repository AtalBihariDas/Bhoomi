import { NextRequest, NextResponse } from 'next/server';
import { PropertyRepository } from '@/lib/data/repository';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = Number(searchParams.get('lat'));
    const lng = Number(searchParams.get('lng'));
    const price = Number(searchParams.get('price'));
    const excludeId = searchParams.get('excludeId') || undefined;

    if (isNaN(lat) || isNaN(lng) || isNaN(price)) {
      return NextResponse.json(
        { success: false, error: 'Valid lat, lng, and price query parameters are required.' },
        { status: 400 }
      );
    }

    const duplicates = PropertyRepository.findDuplicates(lat, lng, price, excludeId);

    return NextResponse.json({
      success: true,
      data: duplicates,
      count: duplicates.length,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
