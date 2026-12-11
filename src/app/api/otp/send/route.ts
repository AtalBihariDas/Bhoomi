import { NextRequest, NextResponse } from 'next/server';
import { PhoneVerificationService } from '@/lib/sms/service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phone, userId } = body;

    if (!phone) {
      return NextResponse.json(
        { success: false, error: 'Phone number is required.' },
        { status: 400 }
      );
    }

    const result = await PhoneVerificationService.requestOtp(phone, userId);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.message,
          cooldownSeconds: result.cooldownSeconds,
        },
        { status: 429 }
      );
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      cooldownSeconds: result.cooldownSeconds,
      devHint: result.devHint,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to dispatch verification OTP.' },
      { status: 500 }
    );
  }
}
