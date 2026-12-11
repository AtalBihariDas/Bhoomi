import { NextRequest, NextResponse } from 'next/server';
import { UserRepository } from '@/lib/data/repository';

export async function GET() {
  try {
    const users = UserRepository.getAll();
    return NextResponse.json({
      success: true,
      data: users,
      total: users.length,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, role, isSuspended, suspensionReason, actorId } = body;

    if (!userId || !actorId) {
      return NextResponse.json(
        { success: false, error: 'userId and actorId are required.' },
        { status: 400 }
      );
    }

    let updated = null;
    if (role) {
      updated = UserRepository.updateRole(userId, role, actorId);
    }

    if (isSuspended !== undefined) {
      updated = UserRepository.toggleSuspension(userId, isSuspended, suspensionReason || '', actorId);
    }

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'User account updated successfully.',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 403 });
  }
}
