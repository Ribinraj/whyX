import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ActorType, Prisma, ServiceRequestStatus } from '../../generated/prisma';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './reviews.dto';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async get(principal: AuthPrincipal, bookingId: string) {
    const booking = await this.assertCompletedCustomerBooking(principal, bookingId);
    const review = await this.prisma.review.findUnique({
      where: { serviceRequestId: booking.id },
    });
    if (!review) {
      throw new NotFoundException({
        code: 'REVIEW_NOT_FOUND',
        message: 'This booking has not been reviewed yet.',
      });
    }
    return review;
  }

  async create(principal: AuthPrincipal, bookingId: string, dto: CreateReviewDto) {
    const booking = await this.assertCompletedCustomerBooking(principal, bookingId);
    const existing = await this.prisma.review.findUnique({
      where: { serviceRequestId: booking.id },
      select: { id: true },
    });
    if (existing) this.throwAlreadyReviewed();

    try {
      return await this.prisma.review.create({
        data: {
          serviceRequestId: booking.id,
          customerId: booking.customerId,
          overallRating: dto.overallRating,
          professionalismRating: dto.professionalismRating,
          qualityRating: dto.qualityRating,
          punctualityRating: dto.punctualityRating,
          reviewText: dto.reviewText,
          approved: false,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        this.throwAlreadyReviewed();
      }
      throw error;
    }
  }

  private async assertCompletedCustomerBooking(principal: AuthPrincipal, bookingId: string) {
    if (principal.actorType !== ActorType.CUSTOMER) {
      throw new ForbiddenException({
        code: 'REVIEW_CUSTOMER_ONLY',
        message: 'Only customers can access booking reviews.',
      });
    }

    const booking = await this.prisma.serviceRequest.findUnique({
      where: { id: bookingId },
      select: { id: true, customerId: true, status: true },
    });
    if (!booking) {
      throw new NotFoundException({
        code: 'BOOKING_NOT_FOUND',
        message: 'Booking not found.',
      });
    }
    if (booking.customerId !== principal.subject) {
      throw new ForbiddenException({
        code: 'REVIEW_FORBIDDEN',
        message: 'You cannot access the review for this booking.',
      });
    }
    if (booking.status !== ServiceRequestStatus.COMPLETED) {
      throw new ConflictException({
        code: 'REVIEW_NOT_AVAILABLE',
        message: 'A review can be added after the booking is completed.',
      });
    }
    return booking;
  }

  private throwAlreadyReviewed(): never {
    throw new ConflictException({
      code: 'REVIEW_ALREADY_EXISTS',
      message: 'This booking has already been reviewed.',
    });
  }
}
