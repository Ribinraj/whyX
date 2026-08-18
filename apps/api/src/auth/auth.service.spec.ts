import { JwtService } from '@nestjs/jwt';
import { ActorType, OtpPurpose } from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService development OTP', () => {
  const originalEnvironment = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnvironment };
    jest.restoreAllMocks();
  });

  function harness(latest: Record<string, unknown> | null = null) {
    const prisma = {
      customer: { findUnique: jest.fn().mockResolvedValue(null) },
      systemUser: { findUnique: jest.fn() },
      otpRequest: {
        findFirst: jest.fn().mockResolvedValue(latest),
        create: jest.fn().mockImplementation(({ data }: { data: Record<string, unknown> }) => ({
          id: 'otp-request-1',
          expiresAt: data.expiresAt,
          resendAfter: data.resendAfter,
        })),
      },
    };
    return {
      prisma,
      service: new AuthService(prisma as unknown as PrismaService, new JwtService()),
    };
  }

  it('returns a six-digit OTP only when both development gates are enabled', async () => {
    process.env.APP_ENV = 'development';
    process.env.SHOW_DEV_OTP = 'true';
    process.env.JWT_ACCESS_SECRET = 'test-access-secret-at-least-32-characters';
    const { service, prisma } = harness();

    const result = await service.requestOtp({
      mobile: '9000000001',
      actorType: ActorType.CUSTOMER,
      purpose: OtpPurpose.REGISTRATION,
    });

    expect(result.developmentOtp).toMatch(/^\d{6}$/);
    expect(prisma.otpRequest.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ otpHash: expect.not.stringContaining(String(result.developmentOtp)) }),
      }),
    );
  });

  it('does not expose OTP when SHOW_DEV_OTP is disabled', async () => {
    process.env.APP_ENV = 'development';
    process.env.SHOW_DEV_OTP = 'false';
    const { service } = harness();
    const result = await service.requestOtp({
      mobile: '9000000001',
      actorType: ActorType.CUSTOMER,
      purpose: OtpPurpose.REGISTRATION,
    });
    expect(result).not.toHaveProperty('developmentOtp');
  });

  it('enforces resend cooldown', async () => {
    process.env.APP_ENV = 'development';
    const { service } = harness({ resendAfter: new Date(Date.now() + 30_000) });
    await expect(
      service.requestOtp({
        mobile: '9000000001',
        actorType: ActorType.CUSTOMER,
        purpose: OtpPurpose.REGISTRATION,
      }),
    ).rejects.toMatchObject({ status: 429 });
  });
});
