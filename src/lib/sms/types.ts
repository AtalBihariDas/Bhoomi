// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// SMS & OTP Verification Provider Interface
// ==============================================================================

export interface SmsSendResult {
  success: boolean;
  messageId?: string;
  provider: 'mock' | 'msg91' | 'twilio';
  error?: string;
  devCodeNotice?: string; // Explicitly marked development-only hint
}

export interface SmsProvider {
  name: 'mock' | 'msg91' | 'twilio';
  sendOtp(phone: string, otp: string): Promise<SmsSendResult>;
}

export interface OtpSession {
  phone: string;
  codeHash: string;
  attempts: number;
  resendCount: number;
  lastSentAt: number;
  expiresAt: number;
  userId?: string;
}
