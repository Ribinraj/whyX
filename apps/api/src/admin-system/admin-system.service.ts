import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccountStatus,
  ActorType,
  Prisma,
  SystemRole,
} from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import {
  MediaClaimState,
  MediaInventoryQueryDto,
  PermissionListQueryDto,
  ReplaceRolePermissionsDto,
  ReplaceSystemUserRolesDto,
  RoleListQueryDto,
  SystemUserListQueryDto,
  UpdateRoleDto,
} from './admin-system.dto';

const mediaAssetSelect = {
  id: true,
  purpose: true,
  mediaType: true,
  mimeType: true,
  extension: true,
  sizeBytes: true,
  uploaderType: true,
  uploaderId: true,
  claimedByType: true,
  claimedById: true,
  claimedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.MediaAssetSelect;

type SafeMediaAsset = Prisma.MediaAssetGetPayload<{ select: typeof mediaAssetSelect }>;

@Injectable()
export class AdminSystemService {
  constructor(private readonly prisma: PrismaService) {}

  async roles(query: RoleListQueryDto) {
    const matchingRoleNames = query.search
      ? Object.values(SystemRole).filter((name) =>
          name.toLowerCase().includes(query.search!.toLowerCase()),
        )
      : [];
    const where: Prisma.RoleWhereInput = {
      ...(query.active === undefined ? {} : { active: query.active }),
      ...(query.search
        ? {
            OR: [
              ...(matchingRoleNames.length ? [{ name: { in: matchingRoleNames } }] : []),
              { description: { contains: query.search } },
            ],
          }
        : {}),
    };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.role.count({ where }),
      this.prisma.role.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { name: query.sortDirection },
        include: {
          _count: {
            select: {
              users: { where: { user: { deletedAt: null } } },
              permissions: true,
            },
          },
          users: {
            where: { user: { status: AccountStatus.ACTIVE, deletedAt: null } },
            select: { userId: true },
          },
        },
      }),
    ]);
    return {
      data: rows.map(({ users, _count, ...role }) => ({
        ...role,
        userCount: _count.users,
        activeUserCount: users.length,
        permissionCount: _count.permissions,
      })),
      meta: this.meta(query.page, query.pageSize, total),
    };
  }

  async role(roleId: string) {
    const role = await this.prisma.role.findUnique({
      where: { id: roleId },
      include: {
        permissions: {
          orderBy: { permission: { key: 'asc' } },
          include: { permission: true },
        },
        users: {
          where: { user: { deletedAt: null } },
          orderBy: { user: { name: 'asc' } },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                mobile: true,
                email: true,
                status: true,
                lastLoginAt: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });
    if (!role) {
      throw new NotFoundException({ code: 'ROLE_NOT_FOUND', message: 'Role not found.' });
    }
    return {
      id: role.id,
      name: role.name,
      description: role.description,
      active: role.active,
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
      permissions: role.permissions.map(({ permission }) => permission),
      users: role.users.map(({ user }) => user),
    };
  }

  async updateRole(actorId: string, roleId: string, dto: UpdateRoleDto) {
    if (dto.description === undefined && dto.active === undefined) {
      throw new BadRequestException({
        code: 'ROLE_UPDATE_EMPTY',
        message: 'Provide a role description or active state to update.',
      });
    }
    return this.prisma.$transaction(
      async (tx) => {
        const previous = await tx.role.findUnique({ where: { id: roleId } });
        if (!previous) {
          throw new NotFoundException({ code: 'ROLE_NOT_FOUND', message: 'Role not found.' });
        }
        if (previous.name === SystemRole.SUPER_ADMIN && dto.active === false) {
          throw new BadRequestException({
            code: 'LAST_SUPER_ADMIN_REQUIRED',
            message: 'The SUPER_ADMIN role must remain active.',
          });
        }
        const updated = await tx.role.update({
          where: { id: roleId },
          data: {
            ...(dto.description === undefined
              ? {}
              : { description: dto.description.trim() || null }),
            ...(dto.active === undefined ? {} : { active: dto.active }),
          },
        });
        await this.audit(tx, {
          userId: actorId,
          action: 'ROLE_UPDATED',
          entityType: 'Role',
          entityId: roleId,
          previousValue: previous,
          newValue: updated,
        });
        return updated;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  async replaceRolePermissions(
    actorId: string,
    roleId: string,
    dto: ReplaceRolePermissionsDto,
  ) {
    const desiredIds = [...new Set(dto.permissionIds)];
    return this.prisma.$transaction(
      async (tx) => {
        const role = await tx.role.findUnique({
          where: { id: roleId },
          include: { permissions: { select: { permissionId: true } } },
        });
        if (!role) {
          throw new NotFoundException({ code: 'ROLE_NOT_FOUND', message: 'Role not found.' });
        }
        const permissions = desiredIds.length
          ? await tx.permission.findMany({
              where: { id: { in: desiredIds } },
              select: { id: true, key: true },
            })
          : [];
        if (permissions.length !== desiredIds.length) {
          throw new BadRequestException({
            code: 'INVALID_PERMISSION_ASSIGNMENT',
            message: 'One or more permissions do not exist.',
          });
        }
        await tx.rolePermission.deleteMany({ where: { roleId } });
        if (desiredIds.length) {
          await tx.rolePermission.createMany({
            data: desiredIds.map((permissionId) => ({ roleId, permissionId })),
          });
        }
        await tx.role.update({ where: { id: roleId }, data: { updatedAt: new Date() } });
        await this.audit(tx, {
          userId: actorId,
          action: 'ROLE_PERMISSIONS_REPLACED',
          entityType: 'Role',
          entityId: roleId,
          previousValue: { permissionIds: role.permissions.map(({ permissionId }) => permissionId) },
          newValue: {
            permissionIds: desiredIds,
            permissionKeys: permissions.map(({ key }) => key),
          },
        });
        return {
          roleId,
          permissionIds: desiredIds,
          permissions: permissions.sort((left, right) => left.key.localeCompare(right.key)),
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  async permissions(query: PermissionListQueryDto) {
    const where: Prisma.PermissionWhereInput = query.search
      ? {
          OR: [
            { key: { contains: query.search } },
            { description: { contains: query.search } },
          ],
        }
      : {};
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.permission.count({ where }),
      this.prisma.permission.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { key: query.sortDirection },
        include: {
          roles: {
            orderBy: { role: { name: 'asc' } },
            select: { role: { select: { id: true, name: true, active: true } } },
          },
        },
      }),
    ]);
    return {
      data: rows.map(({ roles, ...permission }) => ({
        ...permission,
        roleCount: roles.length,
        roles: roles.map(({ role }) => role),
      })),
      meta: this.meta(query.page, query.pageSize, total),
    };
  }

  async permission(permissionId: string) {
    const permission = await this.prisma.permission.findUnique({
      where: { id: permissionId },
      include: {
        roles: {
          orderBy: { role: { name: 'asc' } },
          select: {
            createdAt: true,
            role: {
              select: {
                id: true,
                name: true,
                description: true,
                active: true,
                _count: { select: { users: true } },
              },
            },
          },
        },
      },
    });
    if (!permission) {
      throw new NotFoundException({
        code: 'PERMISSION_NOT_FOUND',
        message: 'Permission not found.',
      });
    }
    return {
      id: permission.id,
      key: permission.key,
      description: permission.description,
      createdAt: permission.createdAt,
      updatedAt: permission.updatedAt,
      roles: permission.roles.map(({ role, createdAt }) => ({
        id: role.id,
        name: role.name,
        description: role.description,
        active: role.active,
        userCount: role._count.users,
        assignedAt: createdAt,
      })),
    };
  }

  async users(query: SystemUserListQueryDto) {
    const where: Prisma.SystemUserWhereInput = {
      deletedAt: null,
      ...(query.active === undefined
        ? {}
        : { status: query.active ? AccountStatus.ACTIVE : { not: AccountStatus.ACTIVE } }),
      ...(query.role ? { roles: { some: { role: { name: query.role } } } } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search } },
              { mobile: { contains: query.search } },
              { email: { contains: query.search } },
            ],
          }
        : {}),
    };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.systemUser.count({ where }),
      this.prisma.systemUser.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { name: query.sortDirection },
        select: {
          id: true,
          name: true,
          mobile: true,
          email: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
          roles: {
            orderBy: { role: { name: 'asc' } },
            select: {
              createdAt: true,
              role: {
                select: { id: true, name: true, description: true, active: true },
              },
            },
          },
        },
      }),
    ]);
    return {
      data: rows.map(({ roles, ...user }) => ({
        ...user,
        roles: roles.map(({ role, createdAt }) => ({ ...role, assignedAt: createdAt })),
      })),
      meta: this.meta(query.page, query.pageSize, total),
    };
  }

  async replaceUserRoles(
    actorId: string,
    userId: string,
    dto: ReplaceSystemUserRolesDto,
  ) {
    if (Boolean(dto.roleIds) === Boolean(dto.roles)) {
      throw new BadRequestException({
        code: 'ROLE_ASSIGNMENT_CONTRACT_INVALID',
        message: 'Provide exactly one of roleIds or roles.',
      });
    }
    const desiredRoleIds = dto.roleIds ? [...new Set(dto.roleIds)] : null;
    const desiredRoleNames = dto.roles ? [...new Set(dto.roles)] : null;
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const user = await tx.systemUser.findFirst({
            where: { id: userId, deletedAt: null },
            include: { roles: { include: { role: true } } },
          });
          if (!user) {
            throw new NotFoundException({
              code: 'SYSTEM_USER_NOT_FOUND',
              message: 'System user not found.',
            });
          }
          const roles = await tx.role.findMany({
            where: {
              active: true,
              ...(desiredRoleIds
                ? { id: { in: desiredRoleIds } }
                : { name: { in: desiredRoleNames! } }),
            },
            select: { id: true, name: true, description: true, active: true },
          });
          const expectedCount = desiredRoleIds?.length ?? desiredRoleNames?.length ?? 0;
          if (!expectedCount || roles.length !== expectedCount) {
            throw new BadRequestException({
              code: 'INVALID_ROLE_ASSIGNMENT',
              message: 'Every assigned role must exist and be active.',
            });
          }
          const retainsSuperAdmin = roles.some(({ name }) => name === SystemRole.SUPER_ADMIN);
          const currentlySuperAdmin = user.roles.some(
            ({ role }) => role.name === SystemRole.SUPER_ADMIN && role.active,
          );
          if (actorId === userId && !retainsSuperAdmin) {
            throw new BadRequestException({
              code: 'SELF_LOCKOUT_FORBIDDEN',
              message: 'You cannot remove your own active SUPER_ADMIN role.',
            });
          }
          if (
            currentlySuperAdmin &&
            !retainsSuperAdmin &&
            user.status === AccountStatus.ACTIVE
          ) {
            const activeSuperAdmins = await tx.systemUser.count({
              where: {
                status: AccountStatus.ACTIVE,
                deletedAt: null,
                roles: {
                  some: {
                    role: { name: SystemRole.SUPER_ADMIN, active: true },
                  },
                },
              },
            });
            if (activeSuperAdmins <= 1) {
              throw new BadRequestException({
                code: 'LAST_SUPER_ADMIN_REQUIRED',
                message: 'At least one active system user must retain SUPER_ADMIN.',
              });
            }
          }

          await tx.systemUserRole.deleteMany({ where: { userId } });
          await tx.systemUserRole.createMany({
            data: roles.map(({ id: roleId }) => ({ userId, roleId })),
          });
          const now = new Date();
          const updated = await tx.systemUser.update({
            where: { id: userId },
            data: { updatedAt: now },
            select: {
              id: true,
              name: true,
              mobile: true,
              email: true,
              status: true,
              lastLoginAt: true,
              createdAt: true,
              updatedAt: true,
            },
          });
          const revoked = await tx.refreshSession.updateMany({
            where: {
              subjectId: userId,
              actorType: ActorType.SYSTEM_USER,
              revokedAt: null,
            },
            data: { revokedAt: now },
          });
          await this.audit(tx, {
            userId: actorId,
            action: 'SYSTEM_USER_ROLES_REPLACED',
            entityType: 'SystemUser',
            entityId: userId,
            previousValue: {
              roles: user.roles.map(({ role }) => ({ id: role.id, name: role.name })),
            },
            newValue: { roles: roles.map(({ id, name }) => ({ id, name })) },
          });
          return {
            ...updated,
            roles: roles.sort((left, right) => left.name.localeCompare(right.name)),
            refreshSessionsRevoked: revoked.count,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ConflictException({
          code: 'ROLE_ASSIGNMENT_CONFLICT',
          message: 'The role assignment changed concurrently. Reload and try again.',
        });
      }
      throw error;
    }
  }

  async mediaAssets(query: MediaInventoryQueryDto) {
    const where: Prisma.MediaAssetWhereInput = {
      ...(query.purpose ? { purpose: query.purpose } : {}),
      ...(query.mediaType ? { mediaType: query.mediaType } : {}),
      ...(query.uploaderType ? { uploaderType: query.uploaderType } : {}),
      ...(query.claimedByType ? { claimedByType: query.claimedByType } : {}),
      ...this.claimFilter(query.claimState),
      ...(query.search
        ? {
            OR: [
              { id: { contains: query.search } },
              { mimeType: { contains: query.search } },
              { uploaderId: { contains: query.search } },
              { claimedById: { contains: query.search } },
            ],
          }
        : {}),
    };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.mediaAsset.count({ where }),
      this.prisma.mediaAsset.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { [query.sortBy]: query.sortDirection ?? 'desc' },
        select: mediaAssetSelect,
      }),
    ]);
    return {
      data: rows.map((asset) => this.safeMedia(asset)),
      meta: this.meta(query.page, query.pageSize, total),
    };
  }

  async mediaAsset(assetId: string) {
    const asset = await this.prisma.mediaAsset.findUnique({
      where: { id: assetId },
      select: mediaAssetSelect,
    });
    if (!asset) {
      throw new NotFoundException({
        code: 'MEDIA_ASSET_NOT_FOUND',
        message: 'Media asset not found.',
      });
    }
    return this.safeMedia(asset);
  }

  private claimFilter(claimState?: MediaClaimState): Prisma.MediaAssetWhereInput {
    if (claimState === MediaClaimState.CLAIMED) {
      return {
        claimedAt: { not: null },
        claimedByType: { not: null },
        claimedById: { not: null },
      };
    }
    if (claimState === MediaClaimState.UNCLAIMED) {
      return { claimedAt: null, claimedByType: null, claimedById: null };
    }
    if (claimState === MediaClaimState.INCOMPLETE) {
      return {
        AND: [
          {
            OR: [
              { claimedAt: { not: null } },
              { claimedByType: { not: null } },
              { claimedById: { not: null } },
            ],
          },
          {
            OR: [{ claimedAt: null }, { claimedByType: null }, { claimedById: null }],
          },
        ],
      };
    }
    return {};
  }

  private safeMedia(asset: SafeMediaAsset) {
    const claimState =
      asset.claimedAt && asset.claimedByType && asset.claimedById
        ? MediaClaimState.CLAIMED
        : !asset.claimedAt && !asset.claimedByType && !asset.claimedById
          ? MediaClaimState.UNCLAIMED
          : MediaClaimState.INCOMPLETE;
    return {
      ...asset,
      claimState,
      contentPath:
        claimState === MediaClaimState.CLAIMED
          ? `/media/assets/${asset.id}/content`
          : null,
    };
  }

  private meta(page: number, pageSize: number, total: number) {
    return {
      page,
      pageSize,
      total,
      pageCount: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  private audit(
    tx: Prisma.TransactionClient,
    input: {
      userId: string;
      action: string;
      entityType: string;
      entityId: string;
      previousValue: unknown;
      newValue: unknown;
    },
  ) {
    return tx.auditLog.create({
      data: {
        userId: input.userId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        previousValue: this.json(input.previousValue),
        newValue: this.json(input.newValue),
      },
    });
  }

  private json(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  }
}
