import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { AdditionalWorkController, EmployeeJobsController, EmployeeRegistrationController } from './workforce.controller';
import { WorkforceService } from './workforce.service';

@Module({
  imports: [BookingsModule],
  controllers: [EmployeeRegistrationController, EmployeeJobsController, AdditionalWorkController],
  providers: [WorkforceService],
  exports: [WorkforceService],
})
export class WorkforceModule {}
