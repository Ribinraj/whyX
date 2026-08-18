import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { BookingReviewParamsDto, CreateReviewDto } from './reviews.dto';

describe('CreateReviewDto', () => {
  it('accepts ratings in range and trims optional review text', async () => {
    const dto = plainToInstance(CreateReviewDto, {
      overallRating: 5,
      professionalismRating: 4,
      qualityRating: 5,
      punctualityRating: 3,
      reviewText: '  Careful work and a clear explanation.  ',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.reviewText).toBe('Careful work and a clear explanation.');
  });

  it('rejects missing or out-of-range ratings and text over 2000 characters', async () => {
    const dto = plainToInstance(CreateReviewDto, {
      professionalismRating: 0,
      qualityRating: 6,
      punctualityRating: 2.5,
      reviewText: 'x'.repeat(2001),
    });

    const errors = await validate(dto);
    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining([
        'overallRating',
        'professionalismRating',
        'qualityRating',
        'punctualityRating',
        'reviewText',
      ]),
    );
  });

  it('normalizes whitespace-only optional text to undefined', async () => {
    const dto = plainToInstance(CreateReviewDto, { overallRating: 4, reviewText: '   ' });
    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.reviewText).toBeUndefined();
  });
});

describe('BookingReviewParamsDto', () => {
  it('accepts bounded identifiers and rejects path-like input', async () => {
    await expect(
      validate(plainToInstance(BookingReviewParamsDto, { bookingId: 'cm123_booking-1' })),
    ).resolves.toHaveLength(0);
    await expect(
      validate(plainToInstance(BookingReviewParamsDto, { bookingId: '../booking-1' })),
    ).resolves.not.toHaveLength(0);
  });
});
