import { ArgumentMetadata, BadRequestException, ValidationPipe } from '@nestjs/common';
import {
  CancelAdminBookingDto,
  CreateAdminServiceNoteDto,
} from './admin-operations-detail.dto';

const pipe = new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true });

function transform<T>(metatype: new () => T, value: unknown) {
  return pipe.transform(value, { type: 'body', metatype, data: '' } as ArgumentMetadata);
}

describe('Admin operations detail contracts', () => {
  it('trims internal notes and rejects blank content', async () => {
    await expect(transform(CreateAdminServiceNoteDto, { note: '   ' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(transform(CreateAdminServiceNoteDto, { note: '  Customer called operations.  ' }))
      .resolves.toMatchObject({ note: 'Customer called operations.' });
  });

  it('requires an explicit meaningful cancellation reason', async () => {
    await expect(transform(CancelAdminBookingDto, { reason: 'Changed' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(transform(CancelAdminBookingDto, { reason: '  Customer requested cancellation after reschedule.  ' }))
      .resolves.toMatchObject({ reason: 'Customer requested cancellation after reschedule.' });
  });
});
