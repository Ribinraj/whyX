import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ServiceRequestStatus } from '../../generated/prisma';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { BookingsService } from '../bookings/bookings.service';
import {
  AddPhotoDto,
  AdditionalWorkDecisionDto,
  CreateAdditionalWorkDto,
  RegisterEmployeeDto,
} from './workforce.dto';
import { WorkforceService } from './workforce.service';

@ApiTags('Employee registrations')
@Controller('employees/registrations')
export class EmployeeRegistrationController {
  constructor(private readonly workforce: WorkforceService) {}

  @Public()
  @Post()
  register(@Body() dto: RegisterEmployeeDto) {
    return this.workforce.registerEmployee(dto);
  }
}

@ApiTags('Employee jobs')
@ApiBearerAuth()
@Controller('employees/me/jobs')
export class EmployeeJobsController {
  constructor(
    private readonly workforce: WorkforceService,
    private readonly bookings: BookingsService,
  ) {}

  @Get()
  jobs(@CurrentUser() principal: AuthPrincipal, @Query('status') status?: ServiceRequestStatus) {
    return this.workforce.myJobs(principal, status);
  }

  @Post(':bookingId/acknowledge')
  acknowledge(@CurrentUser() principal: AuthPrincipal, @Param('bookingId') bookingId: string) {
    return this.workforce.acknowledge(principal, bookingId);
  }

  @Post(':bookingId/photos')
  addPhoto(
    @CurrentUser() principal: AuthPrincipal,
    @Param('bookingId') bookingId: string,
    @Body() dto: AddPhotoDto,
  ) {
    return this.workforce.addPhoto(principal, bookingId, dto);
  }

  @Post(':bookingId/status/:status')
  status(
    @CurrentUser() principal: AuthPrincipal,
    @Param('bookingId') bookingId: string,
    @Param('status') status: ServiceRequestStatus,
  ) {
    return this.bookings.transition(principal, bookingId, status);
  }

  @Post(':bookingId/additional-work')
  additionalWork(
    @CurrentUser() principal: AuthPrincipal,
    @Param('bookingId') bookingId: string,
    @Body() dto: CreateAdditionalWorkDto,
  ) {
    return this.workforce.proposeAdditionalWork(principal, bookingId, dto);
  }
}

@ApiTags('Additional work')
@ApiBearerAuth()
@Controller('bookings/:bookingId/additional-work')
export class AdditionalWorkController {
  constructor(private readonly workforce: WorkforceService) {}

  @Post(':additionalWorkId/decision')
  decision(
    @CurrentUser() principal: AuthPrincipal,
    @Param('bookingId') bookingId: string,
    @Param('additionalWorkId') additionalWorkId: string,
    @Body() dto: AdditionalWorkDecisionDto,
  ) {
    return this.workforce.decideAdditionalWork(principal, bookingId, additionalWorkId, dto);
  }
}
