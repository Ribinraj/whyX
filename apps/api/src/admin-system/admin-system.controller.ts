import { Body, Controller, Get, Param, Patch, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SystemRole } from '../../generated/prisma';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import {
  MediaInventoryQueryDto,
  PermissionListQueryDto,
  ReplaceRolePermissionsDto,
  ReplaceSystemUserRolesDto,
  RoleListQueryDto,
  SystemUserListQueryDto,
  UpdateRoleDto,
} from './admin-system.dto';
import { AdminSystemService } from './admin-system.service';

@ApiTags('Administration system')
@ApiBearerAuth()
@Roles(SystemRole.SUPER_ADMIN)
@Controller('admin/system')
export class AdminSystemController {
  constructor(private readonly system: AdminSystemService) {}

  @Get('roles')
  @ApiOperation({ summary: 'List immutable system roles with live assignment counts' })
  roles(@Query() query: RoleListQueryDto) {
    return this.system.roles(query);
  }

  @Get('roles/:roleId')
  @ApiOperation({ summary: 'Read a role, its permissions, and assigned users' })
  role(@Param('roleId') roleId: string) {
    return this.system.role(roleId);
  }

  @Patch('roles/:roleId')
  @ApiOperation({ summary: 'Update the mutable description and active state of a role' })
  updateRole(
    @CurrentUser() principal: AuthPrincipal,
    @Param('roleId') roleId: string,
    @Body() dto: UpdateRoleDto,
  ) {
    return this.system.updateRole(principal.subject, roleId, dto);
  }

  @Put('roles/:roleId/permissions')
  @ApiOperation({ summary: 'Atomically replace the complete permission set for a role' })
  replaceRolePermissions(
    @CurrentUser() principal: AuthPrincipal,
    @Param('roleId') roleId: string,
    @Body() dto: ReplaceRolePermissionsDto,
  ) {
    return this.system.replaceRolePermissions(principal.subject, roleId, dto);
  }

  @Get('permissions')
  @ApiOperation({ summary: 'List permission definitions and role usage' })
  permissions(@Query() query: PermissionListQueryDto) {
    return this.system.permissions(query);
  }

  @Get('permissions/:permissionId')
  @ApiOperation({ summary: 'Read one permission definition and its assigned roles' })
  permission(@Param('permissionId') permissionId: string) {
    return this.system.permission(permissionId);
  }

  @Get('users')
  @ApiOperation({ summary: 'List system users with complete multi-role assignments' })
  users(@Query() query: SystemUserListQueryDto) {
    return this.system.users(query);
  }

  @Put('users/:userId/roles')
  @ApiOperation({ summary: 'Atomically replace one system user multi-role assignment' })
  replaceUserRoles(
    @CurrentUser() principal: AuthPrincipal,
    @Param('userId') userId: string,
    @Body() dto: ReplaceSystemUserRolesDto,
  ) {
    return this.system.replaceUserRoles(principal.subject, userId, dto);
  }

  @Get('media-assets')
  @ApiOperation({ summary: 'List safe media metadata and claim state; excludes provider storage keys' })
  mediaAssets(@Query() query: MediaInventoryQueryDto) {
    return this.system.mediaAssets(query);
  }

  @Get('media-assets/:assetId')
  @ApiOperation({ summary: 'Read safe metadata for one media asset' })
  mediaAsset(@Param('assetId') assetId: string) {
    return this.system.mediaAsset(assetId);
  }
}
