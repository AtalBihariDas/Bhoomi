// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Mock SMS Provider Adapter (Development & Testing)
// ==============================================================================

import { SmsProvider, SmsSendResult } from './types';

export class MockSmsProvider implements SmsProvider {
  name = 'mock' as const;

  async sendOtp(phone: string, otp: string): Promise<SmsSendResult> {
    // In dev mode, we log clearly and return explicit notice
    console.log(`[BHOOMI DEV SMS GATEWAY] Dispatching 6-digit OTP to ${phone}: ${otp}`);

    return {
      success: true,
      provider: 'mock',
      messageId: `mock-msg-${Date.now()}`,
      devCodeNotice: `[DEV MODE] OTP sent to ${phone}: ${otp}`,
    };
  }
}
