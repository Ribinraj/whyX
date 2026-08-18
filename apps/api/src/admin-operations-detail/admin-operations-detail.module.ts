import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { AdminOperationsDetailController } from './admin-operations-detail.controller';
import { AdminOperationsDetailService } from './admin-operations-detail.service';

@Module({
  imports: [BookingsModule],
  controllers: [AdminOperationsDetailController],
  providers: [AdminOperationsDetailService],
})
export class AdminOperationsDetailModule {}
