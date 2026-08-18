import { ArgumentMetadata, BadRequestException, ValidationPipe } from '@nestjs/common';
import {
  AdminListQueryDto,
  CreatePricingOptionDto,
  ReconcilePaymentDto,
  UpdateAdminSettingsDto,
} from './admin.dto';

const pipe = new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true });

function transform<T>(metatype: new () => T, value: unknown, type: ArgumentMetadata['type'] = 'body') {
  return pipe.transform(value, { type, metatype, data: '' });
}

describe('Admin API contracts', () => {
  it('accepts typed payment and assignment filters without leaking UI-only query keys', async () => {
    await expect(
      transform(
        AdminListQueryDto,
        {
          page: '2',
          pageSize: '50',
          assigned: 'false',
          paymentStatus: 'CAPTURED',
          sortBy: 'grandTotalPaise',
          sortDirection: 'desc',
        },
        'query',
      ),
    ).resolves.toMatchObject({ page: 2, pageSize: 50, assigned: false, paymentStatus: 'CAPTURED' });
  });

  it('requires integer paise at the pricing boundary', async () => {
    await expect(
      transform(CreatePricingOptionDto, {
        type: 'VARIANT',
        serviceId: 'service-1',
        name: '2 BHK',
        code: 'TWO_BHK',
        pricePaise: 449900.5,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('keeps provider credentials and provider mode switches outside public settings', async () => {
    await expect(
      transform(UpdateAdminSettingsDto, {
        companyName: 'WhyX Home Services',
        googleMapsApiKey: 'must-never-enter-this-contract',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      transform(UpdateAdminSettingsDto, {
        companyName: 'WhyX Home Services',
        paymentProvider: 'razorpay',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('requires a settlement reference for an audited reconciliation', async () => {
    await expect(transform(ReconcilePaymentDto, { note: 'Matched against settlement' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      transform(ReconcilePaymentDto, { settlementReference: 'SETTLEMENT-20260813', note: 'Matched' }),
    ).resolves.toMatchObject({ settlementReference: 'SETTLEMENT-20260813' });
  });
});

