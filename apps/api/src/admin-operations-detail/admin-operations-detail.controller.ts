import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SystemRole } from '../../generated/prisma';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import {
  CancelAdminBookingDto,
  CreateAdminServiceNoteDto,
} from './admin-operations-detail.dto';
import { AdminOperationsDetailService } from './admin-operations-detail.service';

@ApiTags('Admin operation details')
@ApiBearerAuth()
@Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER, SystemRole.ACCOUNTS)
@Controller('admin/operations')
export class AdminOperationsDetailController {
  constructor(private readonly details: AdminOperationsDetailService) {}

  @Get('bookings/:id')
  @Permissions('bookings.read')
  @ApiOperation({ summary: 'Read the complete authorized booking operations record' })
  booking(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.details.booking(principal, id);
  }

  @Post('bookings/:id/notes')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('bookings.manage')
  @ApiOperation({ summary: 'Add an audited internal note to a booking' })
  note(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: CreateAdminServiceNoteDto,
  ) {
    return this.details.addInternalNote(principal, id, dto.note);
  }

  @Post('bookings/:id/cancellation')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('bookings.manage')
  @ApiOperation({ summary: 'Cancel a booking through the legal state transition' })
  cancel(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: CancelAdminBookingDto,
  ) {
    return this.details.cancelBooking(principal, id, dto.reason);
  }

  @Post('bookings/:id/review/approval')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('bookings.manage')
  @ApiOperation({ summary: 'Approve a completed booking review for public catalogue display' })
  approveReview(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.details.approveReview(principal, id);
  }

  @Get('customers/:id')
  @Permissions('customers.read')
  @ApiOperation({ summary: 'Read a complete customer operations record' })
  customer(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.details.customer(principal, id);
  }

  @Get('payments/:id')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.ACCOUNTS)
  @Permissions('payments.read')
  @ApiOperation({ summary: 'Read a complete payment and reconciliation record' })
  payment(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.details.payment(principal, id);
  }
}
