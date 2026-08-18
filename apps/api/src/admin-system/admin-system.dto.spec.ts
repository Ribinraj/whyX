import { ArgumentMetadata, BadRequestException, ValidationPipe } from '@nestjs/common';
import {
  MediaClaimState,
  MediaInventoryQueryDto,
  ReplaceRolePermissionsDto,
  ReplaceSystemUserRolesDto,
  RoleListQueryDto,
} from './admin-system.dto';

const pipe = new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true });

function transform<T>(metatype: new () => T, value: unknown, type: ArgumentMetadata['type'] = 'body') {
  return pipe.transform(value, { type, metatype, data: '' });
}

describe('Admin system contracts', () => {
  it('normalizes bounded pagination and boolean role filters', async () => {
    await expect(
      transform(RoleListQueryDto, { page: '2', pageSize: '50', active: 'false' }, 'query'),
    ).resolves.toMatchObject({ page: 2, pageSize: 50, active: false });
    await expect(
      transform(RoleListQueryDto, { pageSize: '101' }, 'query'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('requires unique permission ids for a complete atomic replacement', async () => {
    await expect(
      transform(ReplaceRolePermissionsDto, { permissionIds: ['permission-1', 'permission-2'] }),
    ).resolves.toMatchObject({ permissionIds: ['permission-1', 'permission-2'] });
    await expect(
      transform(ReplaceRolePermissionsDto, { permissionIds: ['permission-1', 'permission-1'] }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('supports role-id and legacy role-name assignment shapes while rejecting empty sets', async () => {
    await expect(
      transform(ReplaceSystemUserRolesDto, { roleIds: ['role-1', 'role-2'] }),
    ).resolves.toMatchObject({ roleIds: ['role-1', 'role-2'] });
    await expect(
      transform(ReplaceSystemUserRolesDto, { roles: ['ADMIN', 'MANAGER'] }),
    ).resolves.toMatchObject({ roles: ['ADMIN', 'MANAGER'] });
    await expect(
      transform(ReplaceSystemUserRolesDto, { roleIds: [] }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('accepts explicit incomplete-claim inventory filtering and forbids unknown provider fields', async () => {
    await expect(
      transform(MediaInventoryQueryDto, { claimState: MediaClaimState.INCOMPLETE, sortBy: 'sizeBytes' }, 'query'),
    ).resolves.toMatchObject({ claimState: MediaClaimState.INCOMPLETE, sortBy: 'sizeBytes' });
    await expect(
      transform(MediaInventoryQueryDto, { storageKey: 'private/provider/key' }, 'query'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
