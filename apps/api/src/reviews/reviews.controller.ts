import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { BookingReviewParamsDto, CreateReviewDto } from './reviews.dto';
import { ReviewsService } from './reviews.service';

@ApiTags('Reviews')
@ApiBearerAuth()
@Controller('bookings')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get(':bookingId/review')
  get(
    @CurrentUser() principal: AuthPrincipal,
    @Param() params: BookingReviewParamsDto,
  ) {
    return this.reviews.get(principal, params.bookingId);
  }

  @Post(':bookingId/review')
  create(
    @CurrentUser() principal: AuthPrincipal,
    @Param() params: BookingReviewParamsDto,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviews.create(principal, params.bookingId, dto);
  }
}
