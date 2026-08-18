import { BadRequestException } from '@nestjs/common';
import { extractQuoteMediaKeys } from './quote-media.guard';

const field = (overrides: Record<string, unknown> = {}) => ({
  id: 'photo-field',
  label: 'Damage photographs',
  fieldType: 'MULTIPLE_IMAGE_UPLOAD',
  required: true,
  validation: null,
  ...overrides,
});

describe('extractQuoteMediaKeys', () => {
  it('does not treat an empty array as a required upload', () => {
    expect(() =>
      extractQuoteMediaKeys([field()], [{ fieldId: 'photo-field', value: [] }]),
    ).toThrow(expect.objectContaining({ response: expect.objectContaining({ code: 'INVALID_QUOTE_MEDIA_COUNT' }) }));
  });

  it('enforces configured minItems and maxItems', () => {
    const configured = field({ validation: { minItems: 2, maxItems: 3 } });
    expect(() =>
      extractQuoteMediaKeys([configured], [{ fieldId: 'photo-field', value: ['one'] }]),
    ).toThrow(BadRequestException);
    expect(() =>
      extractQuoteMediaKeys(
        [configured],
        [{ fieldId: 'photo-field', value: ['one', 'two', 'three', 'four'] }],
      ),
    ).toThrow(BadRequestException);
    expect(
      extractQuoteMediaKeys([configured], [{ fieldId: 'photo-field', value: ['one', 'two'] }]),
    ).toEqual(['one', 'two']);
  });

  it('honors configured file count aliases without inventing an unconfigured multiple-image maximum', () => {
    const exact = field({ validation: { fileCount: 2 } });
    expect(() =>
      extractQuoteMediaKeys([exact], [{ fieldId: 'photo-field', value: ['one'] }]),
    ).toThrow(BadRequestException);
    expect(
      extractQuoteMediaKeys([exact], [{ fieldId: 'photo-field', value: ['one', 'two'] }]),
    ).toEqual(['one', 'two']);

    const manyKeys = Array.from({ length: 12 }, (_, index) => `photo-${index}`);
    expect(extractQuoteMediaKeys([field()], [{ fieldId: 'photo-field', value: manyKeys }])).toEqual(manyKeys);
  });

  it('leaves non-upload answer values unaffected', () => {
    expect(
      extractQuoteMediaKeys(
        [field({ id: 'description', fieldType: 'TEXTAREA', validation: null })],
        [{ fieldId: 'description', value: { arbitrary: 'domain value' } }],
      ),
    ).toEqual([]);
  });

  it('rejects a key repeated across photo fields', () => {
    expect(() =>
      extractQuoteMediaKeys(
        [field(), field({ id: 'second-photo-field' })],
        [
          { fieldId: 'photo-field', value: ['same-key'] },
          { fieldId: 'second-photo-field', value: ['same-key'] },
        ],
      ),
    ).toThrow(expect.objectContaining({ response: expect.objectContaining({ code: 'DUPLICATE_QUOTE_MEDIA' }) }));
  });
});
