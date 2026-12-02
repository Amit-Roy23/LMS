import { describe, it, expect } from 'vitest';
import { otpService } from '../src/services/otp.service.js';

/** Hand-made requests with a missing or malformed challenge id must get a clear 400, never a server error. */
describe('OTP input checks', () => {
  for (const challengeId of [undefined, '', 'not-an-id', 123]) {
    it(`rejects challengeId=${JSON.stringify(challengeId)} as an invalid code`, async () => {
      await expect(otpService.verify({ challengeId: challengeId as any, code: '123456', purpose: 'STEP_UP' })).rejects.toMatchObject({ statusCode: 400 });
    });
  }
  it('rejects a missing code', async () => {
    await expect(otpService.verify({ challengeId: '00000000-0000-0000-0000-000000000000', code: '', purpose: 'LOGIN_DEVICE' })).rejects.toMatchObject({ statusCode: 400 });
  });
});
