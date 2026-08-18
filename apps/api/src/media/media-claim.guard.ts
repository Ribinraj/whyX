import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ActorType, MediaPurpose, PhotoType } from '../../generated/prisma';

export interface MediaAssetClaimSnapshot {
  id: string;
  storageKey: string;
  purpose: MediaPurpose;
  uploaderType: ActorType;
  uploaderId: string;
  claimedAt: Date | null;
}

export interface ExpectedMediaClaim {
  uploaderType: ActorType;
  uploaderId: string;
  purpose: MediaPurpose;
}

/**
 * Validates provenance without disclosing uploader identity in API errors.
 * The caller must still use a conditional update on claimedAt to close races.
 */
export function assertMediaAssetClaimable(
  asset: MediaAssetClaimSnapshot | null | undefined,
  expected: ExpectedMediaClaim,
): asserts asset is MediaAssetClaimSnapshot {
  if (!asset) {
    throw new NotFoundException({
      code: 'MEDIA_ASSET_NOT_FOUND',
      message: 'The uploaded media key does not exist.',
    });
  }
  if (asset.uploaderType !== expected.uploaderType || asset.uploaderId !== expected.uploaderId) {
    throw new ForbiddenException({
      code: 'MEDIA_UPLOADER_MISMATCH',
      message: 'This media upload belongs to a different account.',
    });
  }
  if (asset.purpose !== expected.purpose) {
    throw new BadRequestException({
      code: 'MEDIA_PURPOSE_MISMATCH',
      message: 'This media upload cannot be used for the requested purpose.',
    });
  }
  if (asset.claimedAt !== null) {
    throw new ConflictException({
      code: 'MEDIA_ALREADY_CLAIMED',
      message: 'This media upload has already been used.',
    });
  }
}

export function purposeForServicePhoto(photoType: PhotoType): MediaPurpose {
  switch (photoType) {
    case PhotoType.BEFORE:
      return MediaPurpose.SERVICE_BEFORE;
    case PhotoType.DURING:
      return MediaPurpose.SERVICE_DURING;
    case PhotoType.AFTER:
      return MediaPurpose.SERVICE_AFTER;
    default:
      throw new BadRequestException({
        code: 'SERVICE_PHOTO_TYPE_UNSUPPORTED',
        message: 'Uploaded evidence must be identified as before, during, or after service.',
      });
  }
}

export function mediaClaimRace(): ConflictException {
  return new ConflictException({
    code: 'MEDIA_ALREADY_CLAIMED',
    message: 'This media upload has already been used.',
  });
}
