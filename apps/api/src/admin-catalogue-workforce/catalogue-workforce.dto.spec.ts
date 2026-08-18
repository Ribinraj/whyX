import { ArgumentMetadata, BadRequestException, ValidationPipe } from '@nestjs/common';
import {
  ManageServiceAddonDto,
  ManageServiceVariantDto,
  UpdateEmployeeProfileDto,
  UpdateServiceProfileDto,
} from './catalogue-workforce.dto';

const pipe = new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true });

function transform<T>(metatype: new () => T, value: unknown, type: ArgumentMetadata['type'] = 'body') {
  return pipe.transform(value, { type, metatype, data: '' });
}

describe('Catalogue and workforce detail contracts', () => {
  it('keeps all commercial fields as integer paise or basis points', async () => {
    await expect(transform(ManageServiceVariantDto, {
      name: '2 BHK', code: 'TWO_BHK', pricePaise: 449900.5, estimatedDurationMinutes: 120,
    })).rejects.toBeInstanceOf(BadRequestException);
    await expect(transform(ManageServiceAddonDto, {
      name: 'Filter replacement', pricePaise: 19900, taxRateBps: 1800, estimatedAdditionalDurationMinutes: 15,
    })).resolves.toMatchObject({ pricePaise: 19900, taxRateBps: 1800 });
  });

  it('allows clearing existing media metadata but rejects unsupported URL schemes', async () => {
    await expect(transform(UpdateServiceProfileDto, { thumbnailUrl: null })).resolves.toMatchObject({ thumbnailUrl: null });
    await expect(transform(UpdateServiceProfileDto, { thumbnailUrl: 'javascript:alert(1)' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('validates structured payout rules and coverage bounds', async () => {
    await expect(transform(UpdateEmployeeProfileDto, {
      serviceRadiusKm: 20,
      payoutRule: { type: 'PERCENTAGE', percentageBps: 2250 },
    })).resolves.toMatchObject({ serviceRadiusKm: 20, payoutRule: { percentageBps: 2250 } });
    await expect(transform(UpdateEmployeeProfileDto, {
      serviceRadiusKm: 251,
      payoutRule: { type: 'PERCENTAGE', percentageBps: 2250 },
    })).rejects.toBeInstanceOf(BadRequestException);
  });
});
