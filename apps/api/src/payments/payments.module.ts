import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { DevelopmentPaymentProvider } from './development-payment.provider';
import { PAYMENT_PROVIDER } from './payment-provider';
import { PaymentStateMachine } from './payment-state-machine';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

@Module({
  imports: [BookingsModule],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    PaymentStateMachine,
    DevelopmentPaymentProvider,
    { provide: PAYMENT_PROVIDER, useExisting: DevelopmentPaymentProvider },
  ],
  exports: [PaymentsService, PaymentStateMachine, PAYMENT_PROVIDER],
})
export class PaymentsModule {}
