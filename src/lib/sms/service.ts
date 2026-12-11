// ==============================================================================
// BHOOMI - PAN-INDIA REAL ESTATE MARKETPLACE
// Secure Phone OTP Verification Service
// ==============================================================================

import crypto from 'crypto';
import { normalizeIndianPhone, isValidIndianMobile } from '../formatters';
import { MockSmsProvider } from './mockProvider';
import { SmsProvider, OtpSession, SmsSendResult } from './types';
import { UserRepository, AuditRepository } from '../data/repository';

// In-memory store for active OTP verification sessions
declare global {
  var __bhoomi_otp_sessions: Map<string, OtpSession> | undefined;
}

if (!globalThis.__bhoomi_otp_sessions) {
  globalThis.__bhoomi_otp_sessions = new Map();
}

const COOLDOWN_MS = 60 * 1000; // 60 seconds cooldown
const EXPIRATION_MS = 5 * 60 * 1000; // 5 minutes expiration
const MAX_ATTEMPTS = 3;
const MAX_RESENDS = 3;

export class PhoneVerificationService {
  private static provider: SmsProvider = new MockSmsProvider();

  /**
   * Generates a secure hash of the OTP using SHA-256 + salt
   */
  private static hashOtp(phone: string, otp: string): string {
    const salt = process.env.OTP_SALT || 'bhoomi_secure_otp_salt_2026';
    return crypto.createHash('sha256').update(`${phone}:${otp}:${salt}`).digest('hex');
  }

  /**
   * Request OTP generation & dispatch
   */
  static async requestOtp(
    phoneInput: string,
    userId?: string
  ): Promise<{ success: boolean; message: string; cooldownSeconds?: number; devHint?: string }> {
    const normalizedPhone = normalizeIndianPhone(phoneInput);

    if (!isValidIndianMobile(normalizedPhone)) {
      return {
        success: false,
        message: 'Invalid Indian mobile number. Please enter a valid 10-digit mobile number.',
      };
    }

    const sessions = globalThis.__bhoomi_otp_sessions!;
    const existing = sessions.get(normalizedPhone);
    const now = Date.now();

    // Check cooldown
    if (existing && now - existing.lastSentAt < COOLDOWN_MS) {
      const remainingSeconds = Math.ceil((COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
      return {
        success: false,
        message: `Please wait ${remainingSeconds} seconds before requesting a new OTP.`,
        cooldownSeconds: remainingSeconds,
      };
    }

    // Check max resend count
    if (existing && existing.resendCount >= MAX_RESENDS && now < existing.expiresAt) {
      return {
        success: false,
        message: 'Maximum OTP request limit reached for this session. Please try again after 5 minutes.',
      };
    }

    // Generate cryptographically random 6-digit OTP
    const otpNumber = crypto.randomInt(100000, 999999).toString();
    const codeHash = this.hashOtp(normalizedPhone, otpNumber);

    const session: OtpSession = {
      phone: normalizedPhone,
      codeHash,
      attempts: 0,
      resendCount: existing ? existing.resendCount + 1 : 1,
      lastSentAt: now,
      expiresAt: now + EXPIRATION_MS,
      userId,
    };

    sessions.set(normalizedPhone, session);

    // Dispatch via configured SMS provider
    const result: SmsSendResult = await this.provider.sendOtp(normalizedPhone, otpNumber);

    return {
      success: true,
      message: `Verification code sent to ${normalizedPhone}`,
      cooldownSeconds: 60,
      devHint: result.devCodeNotice,
    };
  }

  /**
   * Verify entered OTP code server-side
   */
  static async verifyOtp(
    phoneInput: string,
    enteredOtp: string,
    userId?: string
  ): Promise<{ success: boolean; message: string; user?: any }> {
    const normalizedPhone = normalizeIndianPhone(phoneInput);
    const sessions = globalThis.__bhoomi_otp_sessions!;
    const session = sessions.get(normalizedPhone);
    const now = Date.now();

    if (!session) {
      return {
        success: false,
        message: 'No active OTP verification request found. Please request a new code.',
      };
    }

    // Check expiration
    if (now > session.expiresAt) {
      sessions.delete(normalizedPhone);
      return {
        success: false,
        message: 'OTP has expired. Please request a new verification code.',
      };
    }

    // Check max attempts
    if (session.attempts >= MAX_ATTEMPTS) {
      sessions.delete(normalizedPhone);
      return {
        success: false,
        message: 'Too many incorrect attempts. This OTP has been invalidated for security. Please request a new code.',
      };
    }

    // Verify hash
    const inputHash = this.hashOtp(normalizedPhone, enteredOtp.trim());
    if (inputHash !== session.codeHash) {
      session.attempts += 1;
      const remaining = MAX_ATTEMPTS - session.attempts;
      return {
        success: false,
        message: `Incorrect code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      };
    }

    // OTP is valid!
    sessions.delete(normalizedPhone);

    // Update user profile if userId provided
    const targetUserId = userId || session.userId;
    let updatedUser = null;
    if (targetUserId) {
      updatedUser = UserRepository.updatePhoneVerification(targetUserId, normalizedPhone);
      AuditRepository.log({
        actor_id: targetUserId,
        action: 'PHONE_VERIFIED',
        entity_type: 'user',
        entity_id: targetUserId,
        details: { phone: normalizedPhone, provider: this.provider.name },
      });
    }

    return {
      success: true,
      message: 'Phone number successfully verified!',
      user: updatedUser,
    };
  }
}
