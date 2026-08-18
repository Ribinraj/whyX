import { BadRequestException } from '@nestjs/common';
import {
  AccountStatus,
  ActorType,
  MediaPurpose,
  MediaType,
  SystemRole,
} from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { MediaClaimState, MediaInventoryQueryDto } from './admin-system.dto';
import { AdminSystemService } from './admin-system.service';

describe('AdminSystemService', () => {
  function harness() {
    const tx = {
      role: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
      },
      permission: { findMany: jest.fn() },
      rolePermission: { deleteMany: jest.fn(), createMany: jest.fn() },
      systemUser: { findFirst: jest.fn(), count: jest.fn(), update: jest.fn() },
      systemUserRole: { deleteMany: jest.fn(), createMany: jest.fn() },
      refreshSession: { updateMany: jest.fn() },
      auditLog: { create: jest.fn().mockResolvedValue({ id: 'audit-1' }) },
    };
    const prisma = {
      ...tx,
      mediaAsset: { count: jest.fn(), findMany: jest.fn(), findUnique: jest.fn() },
      $transaction: jest.fn().mockImplementation(async (operation: unknown) => {
        if (Array.isArray(operation)) return Promise.all(operation);
        return (operation as (client: typeof tx) => Promise<unknown>)(tx);
      }),
    } as unknown as PrismaService;
    return { service: new AdminSystemService(prisma), prisma: prisma as any, tx };
  }

  it('replaces a complete permission set and writes its audit in the same transaction', async () => {
    const { service, prisma, tx } = harness();
    tx.role.findUnique.mockResolvedValue({
      id: 'role-1',
      name: SystemRole.ADMIN,
      permissions: [{ permissionId: 'permission-old' }],
    });
    tx.permission.findMany.mockResolvedValue([
      { id: 'permission-2', key: 'bookings.write' },
      { id: 'permission-1', key: 'bookings.read' },
    ]);
    tx.rolePermission.deleteMany.mockResolvedValue({ count: 1 });
    tx.rolePermission.createMany.mockResolvedValue({ count: 2 });
    tx.role.update.mockResolvedValue({ id: 'role-1' });

    await expect(
      service.replaceRolePermissions('admin-1', 'role-1', {
        permissionIds: ['permission-1', 'permission-2'],
      }),
    ).resolves.toMatchObject({
      roleId: 'role-1',
      permissionIds: ['permission-1', 'permission-2'],
      permissions: [{ key: 'bookings.read' }, { key: 'bookings.write' }],
    });
    expect(tx.rolePermission.deleteMany).toHaveBeenCalledWith({ where: { roleId: 'role-1' } });
    expect(tx.rolePermission.createMany).toHaveBeenCalledWith({
      data: [
        { roleId: 'role-1', permissionId: 'permission-1' },
        { roleId: 'role-1', permissionId: 'permission-2' },
      ],
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'admin-1',
        action: 'ROLE_PERMISSIONS_REPLACED',
        entityType: 'Role',
        entityId: 'role-1',
      }),
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it('rejects deactivation of the protected SUPER_ADMIN role before writing', async () => {
    const { service, tx } = harness();
    tx.role.findUnique.mockResolvedValue({ id: 'role-super', name: SystemRole.SUPER_ADMIN, active: true });

    await expect(service.updateRole('admin-1', 'role-super', { active: false })).rejects.toMatchObject({
      response: { code: 'LAST_SUPER_ADMIN_REQUIRED' },
    });
    expect(tx.role.update).not.toHaveBeenCalled();
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });

  it('rejects a Super Admin removing their own SUPER_ADMIN assignment', async () => {
    const { service, tx } = harness();
    tx.systemUser.findFirst.mockResolvedValue({
      id: 'admin-1',
      status: AccountStatus.ACTIVE,
      roles: [{ role: { id: 'role-super', name: SystemRole.SUPER_ADMIN, active: true } }],
    });
    tx.role.findMany.mockResolvedValue([
      { id: 'role-admin', name: SystemRole.ADMIN, description: null, active: true },
    ]);

    await expect(
      service.replaceUserRoles('admin-1', 'admin-1', { roleIds: ['role-admin'] }),
    ).rejects.toMatchObject({ response: { code: 'SELF_LOCKOUT_FORBIDDEN' } });
    expect(tx.systemUserRole.deleteMany).not.toHaveBeenCalled();
  });

  it('rejects removing SUPER_ADMIN from the last active user', async () => {
    const { service, tx } = harness();
    tx.systemUser.findFirst.mockResolvedValue({
      id: 'admin-last',
      status: AccountStatus.ACTIVE,
      roles: [{ role: { id: 'role-super', name: SystemRole.SUPER_ADMIN, active: true } }],
    });
    tx.role.findMany.mockResolvedValue([
      { id: 'role-admin', name: SystemRole.ADMIN, description: null, active: true },
    ]);
    tx.systemUser.count.mockResolvedValue(1);

    await expect(
      service.replaceUserRoles('admin-2', 'admin-last', { roles: [SystemRole.ADMIN] }),
    ).rejects.toMatchObject({ response: { code: 'LAST_SUPER_ADMIN_REQUIRED' } });
    expect(tx.systemUserRole.deleteMany).not.toHaveBeenCalled();
  });

  it('accepts compatible role-name input, replaces roles, revokes sessions, and audits', async () => {
    const { service, tx } = harness();
    tx.systemUser.findFirst.mockResolvedValue({
      id: 'manager-1',
      name: 'Manager',
      status: AccountStatus.ACTIVE,
      roles: [{ role: { id: 'role-manager', name: SystemRole.MANAGER, active: true } }],
    });
    tx.role.findMany.mockResolvedValue([
      { id: 'role-accounts', name: SystemRole.ACCOUNTS, description: 'Finance', active: true },
      { id: 'role-manager', name: SystemRole.MANAGER, description: 'Operations', active: true },
    ]);
    tx.systemUserRole.deleteMany.mockResolvedValue({ count: 1 });
    tx.systemUserRole.createMany.mockResolvedValue({ count: 2 });
    tx.systemUser.update.mockResolvedValue({
      id: 'manager-1',
      name: 'Manager',
      status: AccountStatus.ACTIVE,
    });
    tx.refreshSession.updateMany.mockResolvedValue({ count: 2 });

    await expect(
      service.replaceUserRoles('admin-1', 'manager-1', {
        roles: [SystemRole.MANAGER, SystemRole.ACCOUNTS],
      }),
    ).resolves.toMatchObject({
      id: 'manager-1',
      refreshSessionsRevoked: 2,
      roles: [{ name: SystemRole.ACCOUNTS }, { name: SystemRole.MANAGER }],
    });
    expect(tx.refreshSession.updateMany).toHaveBeenCalledWith({
      where: {
        subjectId: 'manager-1',
        actorType: ActorType.SYSTEM_USER,
        revokedAt: null,
      },
      data: { revokedAt: expect.any(Date) },
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'SYSTEM_USER_ROLES_REPLACED' }),
    });
  });

  it('returns only safe media metadata and reports incomplete claims truthfully', async () => {
    const { service, prisma } = harness();
    prisma.mediaAsset.count.mockResolvedValue(1);
    prisma.mediaAsset.findMany.mockResolvedValue([
      {
        id: 'asset-1',
        purpose: MediaPurpose.QUOTE,
        mediaType: MediaType.IMAGE,
        mimeType: 'image/png',
        extension: 'png',
        sizeBytes: 1024,
        uploaderType: ActorType.CUSTOMER,
        uploaderId: 'customer-1',
        claimedByType: null,
        claimedById: 'quote-1',
        claimedAt: null,
        createdAt: new Date('2026-08-13T06:00:00.000Z'),
        updatedAt: new Date('2026-08-13T06:00:00.000Z'),
      },
    ]);
    const query = Object.assign(new MediaInventoryQueryDto(), {
      page: 1,
      pageSize: 20,
      sortBy: 'createdAt' as const,
      sortDirection: 'desc' as const,
      claimState: MediaClaimState.INCOMPLETE,
    });

    const result = await service.mediaAssets(query);

    expect(result.data[0]).toMatchObject({
      id: 'asset-1',
      claimState: MediaClaimState.INCOMPLETE,
      contentPath: null,
    });
    expect(result.data[0]).not.toHaveProperty('storageKey');
    expect(result.data[0]).not.toHaveProperty('checksumSha256');
    expect(prisma.mediaAsset.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.not.objectContaining({ storageKey: true, checksumSha256: true }),
      }),
    );
  });

  it('rejects ambiguous user-role assignment contracts', async () => {
    const { service } = harness();
    await expect(
      service.replaceUserRoles('admin-1', 'user-1', {
        roleIds: ['role-1'],
        roles: [SystemRole.ADMIN],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
