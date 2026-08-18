import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SystemRole } from '../../generated/prisma';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import {
  AdminListQueryDto,
  CreateSystemUserDto,
  ReconcilePaymentDto,
  UpdateCustomerDto,
  UpdateAdminSettingsDto,
  UpdateSystemUserDto,
} from './admin.dto';
import { SystemAdminService } from './system-admin.service';

@ApiTags('Admin system')
@ApiBearerAuth()
@Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN)
@Controller('admin')
export class SystemAdminController {
  constructor(private readonly system: SystemAdminService) {}

  @Get('system-users')
  @Permissions('users.read')
  users(@Query() query: AdminListQueryDto) {
    return this.system.users(query);
  }

  @Post('system-users')
  @Permissions('users.write')
  createUser(@CurrentUser() principal: AuthPrincipal, @Body() dto: CreateSystemUserDto) {
    return this.system.createUser(principal.subject, dto);
  }

  @Get('system-users/:id')
  @Permissions('users.read')
  user(@Param('id') id: string) {
    return this.system.user(id);
  }

  @Patch('system-users/:id')
  @Permissions('users.write')
  updateUser(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: UpdateSystemUserDto,
  ) {
    return this.system.updateUser(principal.subject, id, dto);
  }

  @Delete('system-users/:id')
  @Permissions('users.write')
  deactivateUser(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.system.deactivateUser(principal.subject, id);
  }

  @Get('customers')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER, SystemRole.ACCOUNTS)
  @Permissions('customers.read')
  customers(@Query() query: AdminListQueryDto) {
    return this.system.customers(query);
  }

  @Get('customers/:id')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER, SystemRole.ACCOUNTS)
  @Permissions('customers.read')
  customer(@Param('id') id: string) {
    return this.system.customer(id);
  }

  @Patch('customers/:id')
  @Permissions('customers.write')
  updateCustomer(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: UpdateCustomerDto,
  ) {
    return this.system.updateCustomer(principal.subject, id, dto);
  }

  @Get('payments')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.ACCOUNTS)
  @Permissions('payments.read')
  payments(@Query() query: AdminListQueryDto) {
    return this.system.payments(query);
  }

  @Post('payments/:id/reconcile')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.ACCOUNTS)
  @Permissions('payments.reconcile')
  reconcilePayment(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: ReconcilePaymentDto,
  ) {
    return this.system.reconcilePayment(principal.subject, id, dto);
  }

  @Get('notifications')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER, SystemRole.ACCOUNTS)
  @Permissions('notifications.read')
  notifications(@Query() query: AdminListQueryDto) {
    return this.system.notifications(query);
  }

  @Get('notifications/:id')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER, SystemRole.ACCOUNTS)
  @Permissions('notifications.read')
  notification(@Param('id') id: string) {
    return this.system.notification(id);
  }

  @Get('settings')
  @Permissions('settings.read')
  settings() {
    return this.system.settings();
  }

  @Put('settings')
  @Permissions('settings.write')
  updateSettings(@CurrentUser() principal: AuthPrincipal, @Body() dto: UpdateAdminSettingsDto) {
    return this.system.updateSettings(principal.subject, dto);
  }

  @Get('audit-logs')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER, SystemRole.ACCOUNTS)
  @Permissions('audit.read')
  auditLogs(@Query() query: AdminListQueryDto) {
    return this.system.auditLogs(query, query.entityType);
  }

  @Get('audit-logs/:id')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER, SystemRole.ACCOUNTS)
  @Permissions('audit.read')
  auditLog(@Param('id') id: string) {
    return this.system.auditLog(id);
  }
}
