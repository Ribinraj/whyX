import { Module } from '@nestjs/common';
import { BookingStateMachine } from './booking-state-machine';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';

@Module({
  controllers: [BookingsController],
  providers: [BookingsService, BookingStateMachine],
  exports: [BookingsService, BookingStateMachine],
})
export class BookingsModule {}
