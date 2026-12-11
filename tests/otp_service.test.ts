import { describe, it, expect, beforeEach } from 'vitest';
import { PhoneVerificationService } from '../src/lib/sms/service';

describe('Phone OTP Verification Service Tests', () => {
  const testPhone = '9820011223';

  it('rejects invalid mobile numbers', async () => {
    const result = await PhoneVerificationService.requestOtp('123456');
    expect(result.success).toBe(false);
    expect(result.message).toContain('Invalid Indian mobile');
  });

  it('dispatches OTP successfully and returns dev hint in mock mode', async () => {
    const result = await PhoneVerificationService.requestOtp(testPhone);
    expect(result.success).toBe(true);
    expect(result.cooldownSeconds).toBe(60);
    expect(result.devHint).toContain('[DEV MODE]');
  });

  it('enforces 60-second cooldown between resend requests', async () => {
    // Request again immediately
    const result = await PhoneVerificationService.requestOtp(testPhone);
    expect(result.success).toBe(false);
    expect(result.message).toContain('Please wait');
  });

  it('rejects invalid OTP attempts', async () => {
    const result = await PhoneVerificationService.verifyOtp(testPhone, '000000');
    expect(result.success).toBe(false);
    expect(result.message).toContain('Incorrect code');
  });
});
