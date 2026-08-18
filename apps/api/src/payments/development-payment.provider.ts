import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { environment } from '../config/env';
import { PaymentIntentInput, PaymentIntentResult, PaymentProvider } from './payment-provider';

@Injectable()
export class DevelopmentPaymentProvider implements PaymentProvider {
  async createIntent(input: PaymentIntentInput): Promise<PaymentIntentResult> {
    if (environment().appEnv !== 'development' || (process.env.PAYMENT_PROVIDER ?? 'development') !== 'development') {
      throw new ServiceUnavailableException({
        code: 'PAYMENT_PROVIDER_UNAVAILABLE',
        message: 'Online payment is unavailable until a production provider is configured.',
      });
    }
    return {
      provider: 'development',
      providerTransactionId: `dev_${randomBytes(12).toString('hex')}`,
      clientPayload: {
        mode: 'development',
        paymentReference: input.reference,
        amountPaise: input.amountPaise,
        currency: input.currency,
        notice: 'No money is moved. Use the explicit development capture/fail endpoint.',
      },
    };
  }
}
