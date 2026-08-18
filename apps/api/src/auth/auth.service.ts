import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AccountStatus, ActorType, OtpPurpose, Prisma, SystemRole } from '../../generated/prisma';
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { environment } from '../config/env';
import { AuthPrincipal } from '../common/types/auth-principal';
import { RefreshTokenDto, RequestOtpDto, VerifyOtpDto } from './auth.dto';

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async requestOtp(dto: RequestOtpDto, requestIp?: string): Promise<Record<string, unknown>> {
    await this.assertEligible(dto);
    const config = environment();
    const latest = await this.prisma.otpRequest.findFirst({
      where: {
        mobile: dto.mobile,
        actorType: dto.actorType,
        purpose: dto.purpose,
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });
    const now = new Date();
    if (latest?.resendAfter && latest.resendAfter > now) {
      const retryAfterSeconds = Math.ceil((latest.resendAfter.getTime() - now.getTime()) / 1000);
      throw new HttpException(
        {
          code: 'OTP_RESEND_COOLDOWN',
          message: `Please wait ${retryAfterSeconds} seconds before requesting another OTP.`,
          details: { retryAfterSeconds },
        },
        429,
      );
    }

    const otp = randomInt(100_000, 1_000_000).toString();
    const salt = randomBytes(16).toString('hex');
    const otpHash = `${salt}:${this.hashOtp(otp, salt)}`;
    const expiresAt = new Date(now.getTime() + config.otpExpirySeconds * 1000);
    const resendAfter = new Date(now.getTime() + config.otpResendCooldownSeconds * 1000);
    const request = await this.prisma.otpRequest.create({
      data: {
        mobile: dto.mobile,
        actorType: dto.actorType,
        purpose: dto.purpose,
        otpHash,
        expiresAt,
        resendAfter,
        maxAttempts: config.otpMaxAttempts,
        requestIpHash: requestIp ? createHash('sha256').update(requestIp).digest('hex') : undefined,
      },
      select: { id: true, expiresAt: true, resendAfter: true },
    });

    return {
      requestId: request.id,
      expiresAt: request.expiresAt,
      resendAfter: request.resendAfter,
      delivery: { channel: 'DEVELOPMENT_SMS', maskedMobile: `******${dto.mobile.slice(-4)}` },
      ...(config.appEnv === 'development' && config.showDevOtp ? { developmentOtp: otp } : {}),
    };
  }

  async verifyOtp(dto: VerifyOtpDto): Promise<{ principal: AuthPrincipal; tokens: Tokens }> {
    const request = await this.prisma.otpRequest.findFirst({
      where: {
        mobile: dto.mobile,
        actorType: dto.actorType,
        purpose: dto.purpose,
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!request) {
      throw new UnauthorizedException({ code: 'OTP_NOT_FOUND', message: 'Request a new OTP before verification.' });
    }
    const now = new Date();
    if (request.expiresAt <= now) {
      throw new UnauthorizedException({ code: 'OTP_EXPIRED', message: 'The OTP has expired. Request a new one.' });
    }
    if (request.attempts >= request.maxAttempts) {
      throw new HttpException(
        { code: 'OTP_ATTEMPTS_EXCEEDED', message: 'Maximum OTP attempts exceeded.' },
        429,
      );
    }

    const [salt, expectedHash] = request.otpHash.split(':');
    const actualHash = this.hashOtp(dto.otp, salt);
    const matches =
      expectedHash.length === actualHash.length &&
      timingSafeEqual(Buffer.from(expectedHash, 'hex'), Buffer.from(actualHash, 'hex'));
    if (!matches) {
      await this.prisma.otpRequest.update({
        where: { id: request.id },
        data: { attempts: { increment: 1 } },
      });
      throw new UnauthorizedException({ code: 'OTP_INVALID', message: 'The OTP is incorrect.' });
    }

    const principal = await this.resolvePrincipal(dto);
    await this.prisma.$transaction(async (tx) => {
      await tx.otpRequest.update({ where: { id: request.id }, data: { consumedAt: now } });
      if (principal.actorType === ActorType.CUSTOMER) {
        await tx.customer.update({ where: { id: principal.subject }, data: { lastLoginAt: now } });
      } else {
        await tx.systemUser.update({ where: { id: principal.subject }, data: { lastLoginAt: now } });
      }
    });

    return { principal, tokens: await this.issueTokens(principal) };
  }

  async refresh(dto: RefreshTokenDto): Promise<Tokens> {
    const tokenHash = this.hashRefreshToken(dto.refreshToken);
    const session = await this.prisma.refreshSession.findUnique({ where: { tokenHash } });
    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      throw new UnauthorizedException({ code: 'REFRESH_TOKEN_INVALID', message: 'The refresh token is invalid or expired.' });
    }
    const principal = await this.principalBySubject(session.subjectId, session.actorType);
    await this.prisma.refreshSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
    return this.issueTokens(principal);
  }

  async logout(refreshToken: string): Promise<{ loggedOut: true }> {
    await this.prisma.refreshSession.updateMany({
      where: { tokenHash: this.hashRefreshToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { loggedOut: true };
  }

  async profile(principal: AuthPrincipal): Promise<Record<string, unknown>> {
    if (principal.actorType === ActorType.CUSTOMER) {
      const customer = await this.prisma.customer.findUnique({
        where: { id: principal.subject },
        select: { id: true, name: true, mobile: true, email: true, mobileVerified: true, status: true },
      });
      if (!customer) throw new NotFoundException();
      return { actorType: principal.actorType, roles: [], ...customer };
    }
    const user = await this.prisma.systemUser.findUnique({
      where: { id: principal.subject },
      select: {
        id: true,
        name: true,
        mobile: true,
        email: true,
        status: true,
        roles: {
          where: { role: { active: true } },
          select: {
            role: {
              select: {
                name: true,
                permissions: { select: { permission: { select: { key: true } } } },
              },
            },
          },
        },
        employee: { select: { id: true, employeeCode: true, employmentType: true, available: true } },
      },
    });
    if (!user) throw new NotFoundException();
    return {
      actorType: principal.actorType,
      ...user,
      roles: user.roles.map(({ role }) => role.name),
      permissions: [...new Set(user.roles.flatMap(({ role }) => role.permissions.map(({ permission }) => permission.key)))],
    };
  }

  private async assertEligible(dto: RequestOtpDto): Promise<void> {
    if (dto.actorType === ActorType.SYSTEM_USER) {
      const user = await this.prisma.systemUser.findUnique({ where: { mobile: dto.mobile } });
      if (!user || user.status !== AccountStatus.ACTIVE) {
        throw new NotFoundException({ code: 'ACCOUNT_NOT_FOUND', message: 'No active system account exists for this mobile number.' });
      }
      if (dto.purpose === OtpPurpose.REGISTRATION) {
        throw new BadRequestException({ code: 'SELF_REGISTRATION_FORBIDDEN', message: 'System users cannot self-register.' });
      }
      return;
    }

    const customer = await this.prisma.customer.findUnique({ where: { mobile: dto.mobile } });
    if (dto.purpose === OtpPurpose.LOGIN && !customer) {
      throw new NotFoundException({ code: 'CUSTOMER_NOT_FOUND', message: 'No customer account exists. Register first.' });
    }
    if (dto.purpose === OtpPurpose.REGISTRATION && customer) {
      throw new ConflictException({ code: 'CUSTOMER_ALREADY_EXISTS', message: 'A customer account already exists. Use login.' });
    }
  }

  private async resolvePrincipal(dto: VerifyOtpDto): Promise<AuthPrincipal> {
    if (dto.actorType === ActorType.CUSTOMER) {
      let customer = await this.prisma.customer.findUnique({ where: { mobile: dto.mobile } });
      if (!customer && dto.purpose === OtpPurpose.REGISTRATION) {
        if (!dto.name) {
          throw new BadRequestException({ code: 'NAME_REQUIRED', message: 'name is required to register a customer.' });
        }
        customer = await this.prisma.customer.create({
          data: { name: dto.name, mobile: dto.mobile, mobileVerified: true },
        });
      }
      if (!customer || customer.status !== AccountStatus.ACTIVE) {
        throw new UnauthorizedException({ code: 'ACCOUNT_UNAVAILABLE', message: 'The customer account is unavailable.' });
      }
      if (!customer.mobileVerified) {
        customer = await this.prisma.customer.update({ where: { id: customer.id }, data: { mobileVerified: true } });
      }
      return { subject: customer.id, actorType: ActorType.CUSTOMER, mobile: customer.mobile, roles: [], permissions: [] };
    }

    const user = await this.prisma.systemUser.findUnique({
      where: { mobile: dto.mobile },
      include: {
        roles: {
          where: { role: { active: true } },
          include: { role: { include: { permissions: { include: { permission: true } } } } },
        },
      },
    });
    if (!user || user.status !== AccountStatus.ACTIVE) {
      throw new UnauthorizedException({ code: 'ACCOUNT_UNAVAILABLE', message: 'The system account is unavailable.' });
    }
    return {
      subject: user.id,
      actorType: ActorType.SYSTEM_USER,
      mobile: user.mobile,
      roles: user.roles.map(({ role }) => role.name),
      permissions: [...new Set(user.roles.flatMap(({ role }) => role.permissions.map(({ permission }) => permission.key)))],
    };
  }

  private async principalBySubject(subject: string, actorType: ActorType): Promise<AuthPrincipal> {
    if (actorType === ActorType.CUSTOMER) {
      const customer = await this.prisma.customer.findUnique({ where: { id: subject } });
      if (!customer || customer.status !== AccountStatus.ACTIVE) throw new UnauthorizedException();
      return { subject, actorType, mobile: customer.mobile, roles: [], permissions: [] };
    }
    const user = await this.prisma.systemUser.findUnique({
      where: { id: subject },
      include: {
        roles: {
          where: { role: { active: true } },
          include: { role: { include: { permissions: { include: { permission: true } } } } },
        },
      },
    });
    if (!user || user.status !== AccountStatus.ACTIVE) throw new UnauthorizedException();
    return {
      subject,
      actorType,
      mobile: user.mobile,
      roles: user.roles.map(({ role }) => role.name),
      permissions: [...new Set(user.roles.flatMap(({ role }) => role.permissions.map(({ permission }) => permission.key)))],
    };
  }

  private async issueTokens(principal: AuthPrincipal): Promise<Tokens> {
    const config = environment();
    const accessToken = await this.jwt.signAsync(
      {
        sub: principal.subject,
        actorType: principal.actorType,
        mobile: principal.mobile,
        roles: principal.roles,
        permissions: principal.permissions ?? [],
        tokenType: 'access',
      },
      { secret: config.accessSecret, expiresIn: config.accessTtlSeconds },
    );
    const refreshToken = randomBytes(48).toString('base64url');
    await this.prisma.refreshSession.create({
      data: {
        subjectId: principal.subject,
        actorType: principal.actorType,
        tokenHash: this.hashRefreshToken(refreshToken),
        expiresAt: new Date(Date.now() + config.refreshTtlSeconds * 1000),
      },
    });
    return { accessToken, refreshToken, expiresInSeconds: config.accessTtlSeconds };
  }

  private hashOtp(otp: string, salt: string): string {
    return createHmac('sha256', environment().accessSecret).update(`${salt}:${otp}`).digest('hex');
  }

  private hashRefreshToken(token: string): string {
    return createHmac('sha256', environment().refreshSecret).update(token).digest('hex');
  }
}
