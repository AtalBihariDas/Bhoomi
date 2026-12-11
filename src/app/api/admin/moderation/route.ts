import { NextRequest, NextResponse } from 'next/server';
import { PropertyRepository } from '@/lib/data/repository';

export async function GET() {
  try {
    const queue = PropertyRepository.getPendingReview();
    return NextResponse.json({
      success: true,
      data: queue,
      total: queue.length,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { propertyId, reviewerId, decision, notes } = body;

    if (!propertyId || !reviewerId || !decision) {
      return NextResponse.json(
        { success: false, error: 'propertyId, reviewerId, and decision (published, rejected, changes_requested) are required.' },
        { status: 400 }
      );
    }

    const updated = PropertyRepository.moderate(propertyId, reviewerId, decision, notes || '');

    return NextResponse.json({
      success: true,
      data: updated,
      message: `Listing moderation status updated to: ${decision}`,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 403 });
  }
}
