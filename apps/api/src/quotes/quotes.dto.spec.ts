import { ArgumentMetadata, BadRequestException, ValidationPipe } from '@nestjs/common';
import {
  CreateQuotationDto,
  QuoteMessageDto,
  RejectQuotationDto,
  RequestQuotationRevisionDto,
} from './quotes.dto';

const pipe = new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true });

function transform<T>(metatype: new () => T, value: unknown) {
  return pipe.transform(value, { type: 'body', metatype, data: '' } as ArgumentMetadata);
}

describe('Quote DTO contracts', () => {
  it('rejects blank operational messages after trimming', async () => {
    await expect(transform(QuoteMessageDto, { message: '   ' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('requires at least one bounded integer-paise quotation line', async () => {
    await expect(transform(CreateQuotationDto, { items: [] })).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      transform(CreateQuotationDto, {
        items: [{ description: 'Repair frame', quantity: 1, unitPricePaise: 120_000.5, taxRateBps: 1800 }],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('accepts multiple valid integer-paise lines', async () => {
    await expect(
      transform(CreateQuotationDto, {
        items: [
          { description: 'Repair frame', quantity: 1, unitPricePaise: 120_000, taxRateBps: 1800 },
          { description: 'Replace hinges', quantity: 2, unitPricePaise: 35_000, taxRateBps: 1800 },
        ],
        discountPaise: 5_000,
        terms: 'Thirty-day workmanship warranty.',
        validUntil: '2026-08-30T18:29:59.000Z',
      }),
    ).resolves.toMatchObject({ items: [{ unitPricePaise: 120_000 }, { unitPricePaise: 35_000 }] });
  });

  it('requires meaningful trimmed customer decision reasons', async () => {
    await expect(transform(RequestQuotationRevisionDto, { message: '   ' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(transform(RejectQuotationDto, {})).rejects.toBeInstanceOf(BadRequestException);
    await expect(transform(RejectQuotationDto, { reason: ' too short ' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      transform(RequestQuotationRevisionDto, { message: '  Please remove the polishing line.  ' }),
    ).resolves.toMatchObject({ message: 'Please remove the polishing line.' });
    await expect(
      transform(RejectQuotationDto, { reason: '  I no longer need this repair service.  ' }),
    ).resolves.toMatchObject({ reason: 'I no longer need this repair service.' });
  });
});
