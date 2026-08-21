import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SystemRole } from '../../generated/prisma';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { AdminReviewQueryDto, ModerateReviewDto } from './reviews.dto';
import { AdminReviewsService } from './admin-reviews.service';

@ApiTags('Admin reviews')
@ApiBearerAuth()
@Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER, SystemRole.ACCOUNTS)
@Controller('admin/reviews')
export class AdminReviewsController {
  constructor(private readonly reviews: AdminReviewsService) {}

  @Get()
  @Permissions('bookings.read')
  @ApiOperation({ summary: 'List customer reviews for admin moderation' })
  list(@CurrentUser() principal: AuthPrincipal, @Query() query: AdminReviewQueryDto) {
    return this.reviews.list(principal, query.status ?? 'pending');
  }

  @Post(':id/approval')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('bookings.manage')
  @ApiOperation({ summary: 'Approve a customer review for public service display' })
  approve(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: ModerateReviewDto,
  ) {
    return this.reviews.approve(principal, id, dto.note);
  }

  @Post(':id/rejection')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('bookings.manage')
  @ApiOperation({ summary: 'Reject a customer review from public service display' })
  reject(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: ModerateReviewDto,
  ) {
    return this.reviews.reject(principal, id, dto.note);
  }
}
