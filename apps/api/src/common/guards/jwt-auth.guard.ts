import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { AccountStatus, ActorType, SystemRole } from '../../../generated/prisma';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { OPTIONAL_AUTH_KEY } from '../decorators/optional-auth.decorator';
import { AuthPrincipal } from '../types/auth-principal';
import { environment } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';

interface AccessPayload {
  sub: string;
  actorType: ActorType;
  mobile: string;
  roles: SystemRole[];
  tokenType: 'access';
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()])) {
      return true;
    }

    const optional = this.reflector.getAllAndOverride<boolean>(OPTIONAL_AUTH_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const request = context.switchToHttp().getRequest<Request & { user?: AuthPrincipal }>();
    const authorization = request.headers.authorization;
    const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined;
    if (!token && optional) return true;
    if (!token) {
      throw new UnauthorizedException({ code: 'AUTH_TOKEN_REQUIRED', message: 'A bearer token is required.' });
    }

    try {
      const payload = await this.jwt.verifyAsync<AccessPayload>(token, {
        secret: environment().accessSecret,
      });
      if (payload.tokenType !== 'access') {
        throw new Error('Invalid token type');
      }
      if (payload.actorType === ActorType.CUSTOMER) {
        const customer = await this.prisma.customer.findFirst({
          where: { id: payload.sub, status: AccountStatus.ACTIVE, deletedAt: null },
          select: { id: true, mobile: true },
        });
        if (!customer) throw new Error('Customer account unavailable');
        request.user = {
          subject: customer.id,
          actorType: ActorType.CUSTOMER,
          mobile: customer.mobile,
          roles: [],
          permissions: [],
        };
      } else {
        const user = await this.prisma.systemUser.findFirst({
          where: { id: payload.sub, status: AccountStatus.ACTIVE, deletedAt: null },
          select: {
            id: true,
            mobile: true,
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
          },
        });
        if (!user) throw new Error('System account unavailable');
        request.user = {
          subject: user.id,
          actorType: ActorType.SYSTEM_USER,
          mobile: user.mobile,
          roles: user.roles.map(({ role }) => role.name),
          permissions: [...new Set(user.roles.flatMap(({ role }) => role.permissions.map(({ permission }) => permission.key)))],
        };
      }
      return true;
    } catch {
      throw new UnauthorizedException({ code: 'AUTH_TOKEN_INVALID', message: 'The bearer token is invalid or expired.' });
    }
  }
}
