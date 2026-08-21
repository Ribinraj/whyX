import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SystemRole } from '../../generated/prisma';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { WorkforceService } from '../workforce/workforce.service';
import {
  AssignEmployeeDto,
  CreateEmployeeDto,
  EmployeeRegistrationApprovalDto,
  EmployeeRegistrationDecisionDto,
  EmployeeRegistrationSearchDto,
  EmployeeSearchDto,
  UpdateEmployeeDto,
} from '../workforce/workforce.dto';
import { AdminListQueryDto } from './admin.dto';
import { OperationsAdminService } from './operations-admin.service';

@ApiTags('Admin operations')
@ApiBearerAuth()
@Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER, SystemRole.ACCOUNTS)
@Controller('admin')
export class OperationsAdminController {
  constructor(
    private readonly operations: OperationsAdminService,
    private readonly workforce: WorkforceService,
  ) {}

  @Get('dashboard')
  @Permissions('dashboard.view')
  dashboard() {
    return this.operations.dashboard();
  }

  @Get('bookings')
  @Permissions('bookings.read')
  bookings(@Query() query: AdminListQueryDto) {
    return this.operations.bookings(query, query.status);
  }

  @Get('quotes')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('quotes.read')
  quotes(@Query() query: AdminListQueryDto) {
    return this.operations.quotes(query);
  }

  @Get('employees')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('workforce.read')
  employees(@Query() query: EmployeeSearchDto) {
    return this.workforce.listEmployees(query);
  }

  @Post('employees')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('workforce.write')
  createEmployee(@Body() dto: CreateEmployeeDto) {
    return this.workforce.createEmployee(dto);
  }

  @Get('employees/registrations')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('workforce.read')
  employeeRegistrations(@Query() query: EmployeeRegistrationSearchDto) {
    return this.workforce.listRegistrations(query);
  }

  @Post('employees/registrations/:id/approval')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('workforce.write')
  approveEmployeeRegistration(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: EmployeeRegistrationApprovalDto,
  ) {
    return this.workforce.approveRegistration(principal, id, dto);
  }

  @Post('employees/registrations/:id/rejection')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('workforce.write')
  rejectEmployeeRegistration(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: EmployeeRegistrationDecisionDto,
  ) {
    return this.workforce.rejectRegistration(principal, id, dto);
  }

  @Get('employees/:id')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('workforce.read')
  employee(@Param('id') id: string) {
    return this.workforce.employee(id);
  }

  @Patch('employees/:id')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('workforce.write')
  updateEmployee(@Param('id') id: string, @Body() dto: UpdateEmployeeDto) {
    return this.workforce.updateEmployee(id, dto);
  }

  @Delete('employees/:id')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('workforce.write')
  deactivateEmployee(@Param('id') id: string) {
    return this.workforce.deactivateEmployee(id);
  }

  @Post('bookings/:bookingId/assignments')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('bookings.assign')
  assign(
    @CurrentUser() principal: AuthPrincipal,
    @Param('bookingId') bookingId: string,
    @Body() dto: AssignEmployeeDto,
  ) {
    return this.workforce.assign(principal, bookingId, dto);
  }
}
