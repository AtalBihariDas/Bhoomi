import { NextRequest, NextResponse } from 'next/server';
import { PropertyRepository } from '@/lib/data/repository';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const property = PropertyRepository.getById(id);

    if (!property) {
      return NextResponse.json({ success: false, error: 'Property not found' }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const includeVersions = searchParams.get('includeVersions') === 'true';

    let versions = undefined;
    if (includeVersions) {
      versions = PropertyRepository.getVersions(property.id);
    }

    return NextResponse.json({
      success: true,
      data: property,
      versions,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const actorId = request.headers.get('x-user-id') || body.actor_id;

    if (!actorId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Missing actor id' },
        { status: 401 }
      );
    }

    const reason = body.change_reason || 'Property details updated';
    delete body.actor_id;
    delete body.change_reason;

    const updated = PropertyRepository.update(id, body, actorId, reason);

    if (!updated) {
      return NextResponse.json({ success: false, error: 'Property not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'Property updated and historical snapshot preserved.',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
