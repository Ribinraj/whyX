import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ActorType, MediaPurpose, PhotoType } from '../../generated/prisma';
import { assertMediaAssetClaimable, purposeForServicePhoto } from './media-claim.guard';

const asset = (overrides: Record<string, unknown> = {}) => ({
  id: 'asset-1',
  storageKey: 'service-before/2026/08/photo.jpg',
  purpose: MediaPurpose.SERVICE_BEFORE,
  uploaderType: ActorType.SYSTEM_USER,
  uploaderId: 'employee-user-1',
  claimedAt: null,
  ...overrides,
});

const expected = {
  uploaderType: ActorType.SYSTEM_USER,
  uploaderId: 'employee-user-1',
  purpose: MediaPurpose.SERVICE_BEFORE,
};

describe('media claim guard', () => {
  it('uses stable security errors for missing, foreign, wrong-purpose and claimed keys', () => {
    expect(() => assertMediaAssetClaimable(null, expected)).toThrow(NotFoundException);
    expect(() => assertMediaAssetClaimable(asset({ uploaderId: 'employee-user-2' }), expected)).toThrow(
      ForbiddenException,
    );
    expect(() => assertMediaAssetClaimable(asset({ purpose: MediaPurpose.SERVICE_AFTER }), expected)).toThrow(
      BadRequestException,
    );
    expect(() => assertMediaAssetClaimable(asset({ claimedAt: new Date() }), expected)).toThrow(ConflictException);

    for (const [candidate, code] of [
      [null, 'MEDIA_ASSET_NOT_FOUND'],
      [asset({ uploaderType: ActorType.CUSTOMER }), 'MEDIA_UPLOADER_MISMATCH'],
      [asset({ uploaderId: 'employee-user-2' }), 'MEDIA_UPLOADER_MISMATCH'],
      [asset({ purpose: MediaPurpose.SERVICE_AFTER }), 'MEDIA_PURPOSE_MISMATCH'],
      [asset({ claimedAt: new Date() }), 'MEDIA_ALREADY_CLAIMED'],
    ] as const) {
      try {
        assertMediaAssetClaimable(candidate, expected);
        throw new Error('Expected media claim validation to fail');
      } catch (error) {
        expect(error).toMatchObject({ response: expect.objectContaining({ code }) });
      }
    }
  });

  it.each([
    [PhotoType.BEFORE, MediaPurpose.SERVICE_BEFORE],
    [PhotoType.DURING, MediaPurpose.SERVICE_DURING],
    [PhotoType.AFTER, MediaPurpose.SERVICE_AFTER],
  ])('maps %s evidence to upload purpose %s', (photoType, purpose) => {
    expect(purposeForServicePhoto(photoType)).toBe(purpose);
  });

  it.each([PhotoType.ISSUE, PhotoType.OTHER])('rejects unsupported evidence type %s', (photoType) => {
    expect(() => purposeForServicePhoto(photoType)).toThrow(
      expect.objectContaining({ response: expect.objectContaining({ code: 'SERVICE_PHOTO_TYPE_UNSUPPORTED' }) }),
    );
  });
});
