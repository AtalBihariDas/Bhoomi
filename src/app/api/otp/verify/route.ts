import { NextRequest, NextResponse } from 'next/server';
import { PhoneVerificationService } from '@/lib/sms/service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phone, otp, userId } = body;

    if (!phone || !otp) {
      return NextResponse.json(
        { success: false, error: 'Phone number and 6-digit OTP code are required.' },
        { status: 400 }
      );
    }

    const result = await PhoneVerificationService.verifyOtp(phone, otp, userId);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      user: result.user,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'OTP verification failed.' },
      { status: 500 }
    );
  }
}
