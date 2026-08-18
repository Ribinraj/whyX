import { ServiceUnavailableException } from '@nestjs/common';
import { DevelopmentPaymentProvider } from './development-payment.provider';

describe('DevelopmentPaymentProvider', () => {
  const originalAppEnv = process.env.APP_ENV;
  const originalProvider = process.env.PAYMENT_PROVIDER;

  afterEach(() => {
    if (originalAppEnv === undefined) delete process.env.APP_ENV;
    else process.env.APP_ENV = originalAppEnv;
    if (originalProvider === undefined) delete process.env.PAYMENT_PROVIDER;
    else process.env.PAYMENT_PROVIDER = originalProvider;
  });

  it('creates an explicitly labelled non-monetary intent only in development', async () => {
    process.env.APP_ENV = 'development';
    process.env.PAYMENT_PROVIDER = 'development';

    await expect(new DevelopmentPaymentProvider().createIntent({
      reference: 'WHYX-PAY-DEMO',
      amountPaise: 129900,
      currency: 'INR',
      customerId: 'customer-1',
    })).resolves.toMatchObject({
      provider: 'development',
      providerTransactionId: expect.stringMatching(/^dev_[a-f0-9]{24}$/),
      clientPayload: {
        mode: 'development',
        amountPaise: 129900,
        notice: expect.stringContaining('No money is moved'),
      },
    });
  });

  it('fails closed outside development instead of issuing a simulated intent', async () => {
    process.env.APP_ENV = 'staging';
    process.env.PAYMENT_PROVIDER = 'development';

    await expect(new DevelopmentPaymentProvider().createIntent({
      reference: 'WHYX-PAY-NOT-ALLOWED',
      amountPaise: 129900,
      currency: 'INR',
      customerId: 'customer-1',
    })).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
