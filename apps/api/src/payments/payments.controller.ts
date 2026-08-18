import { Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaymentStatus } from '../../generated/prisma';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PaymentsService } from './payments.service';

@ApiTags('Payments')
@ApiBearerAuth()
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Get(':id')
  detail(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.payments.detail(principal, id);
  }

  @Post(':id/development/capture')
  @ApiOperation({ summary: 'Development only: explicitly simulate a captured payment' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  capture(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.payments.developmentTransition(principal, id, PaymentStatus.CAPTURED, idempotencyKey);
  }

  @Post(':id/development/fail')
  @ApiOperation({ summary: 'Development only: explicitly simulate a failed payment' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  fail(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.payments.developmentTransition(principal, id, PaymentStatus.FAILED, idempotencyKey);
  }
}
