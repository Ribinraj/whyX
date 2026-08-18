import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ActorType, SystemRole } from '../../../generated/prisma';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { RolesGuard } from './roles.guard';

describe('RolesGuard permission enforcement', () => {
  function context(user: Record<string, unknown>): ExecutionContext {
    return {
      getHandler: () => function handler() {},
      getClass: () => class Controller {},
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    } as unknown as ExecutionContext;
  }

  it('requires both an allowed role and every declared permission', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockImplementation((key: string) =>
        key === ROLES_KEY ? [SystemRole.ADMIN, SystemRole.MANAGER] : ['catalogue.write'],
      ),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(
      guard.canActivate(
        context({
          subject: 'admin-1',
          actorType: ActorType.SYSTEM_USER,
          roles: [SystemRole.ADMIN],
          permissions: ['catalogue.write'],
        }),
      ),
    ).toBe(true);
    expect(() =>
      guard.canActivate(
        context({
          subject: 'admin-1',
          actorType: ActorType.SYSTEM_USER,
          roles: [SystemRole.ADMIN],
          permissions: ['catalogue.read'],
        }),
      ),
    ).toThrow(ForbiddenException);
  });

  it('lets SUPER_ADMIN satisfy configured permissions while retaining role constraints', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockImplementation((key: string) =>
        key === PERMISSIONS_KEY ? ['settings.write'] : [SystemRole.SUPER_ADMIN],
      ),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(
      guard.canActivate(
        context({
          subject: 'super-1',
          actorType: ActorType.SYSTEM_USER,
          roles: [SystemRole.SUPER_ADMIN],
          permissions: [],
        }),
      ),
    ).toBe(true);
  });
});
