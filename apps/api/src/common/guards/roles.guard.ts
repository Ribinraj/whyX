import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SystemRole } from '../../../generated/prisma';
import { Request } from 'express';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { AuthPrincipal } from '../types/auth-principal';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<SystemRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length && !requiredPermissions?.length) return true;

    const request = context.switchToHttp().getRequest<Request & { user?: AuthPrincipal }>();
    const roleAllowed = !required?.length || required.some((role) => request.user?.roles.includes(role));
    const permissionAllowed =
      !requiredPermissions?.length ||
      request.user?.roles.includes(SystemRole.SUPER_ADMIN) ||
      requiredPermissions.every((permission) => request.user?.permissions?.includes(permission));
    if (!request.user || !roleAllowed || !permissionAllowed) {
      throw new ForbiddenException({
        code: 'INSUFFICIENT_PERMISSIONS',
        message: 'Your account is not permitted to perform this action.',
        details: { requiredRoles: required ?? [], requiredPermissions: requiredPermissions ?? [] },
      });
    }
    return true;
  }
}
