import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { BookingListQueryDto, TransitionBookingDto } from './bookings.dto';
import { BookingsService } from './bookings.service';

@ApiTags('Bookings')
@ApiBearerAuth()
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get()
  list(@CurrentUser() principal: AuthPrincipal, @Query() query: BookingListQueryDto) {
    return this.bookings.list(principal, query);
  }

  @Get(':id')
  detail(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.bookings.detail(principal, id);
  }

  @Get(':id/invoice')
  invoice(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.bookings.invoice(principal, id);
  }

  @Post(':id/status')
  transition(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: TransitionBookingDto,
  ) {
    return this.bookings.transition(principal, id, dto.status, dto.reason);
  }
}
