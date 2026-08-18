import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { extname } from 'node:path';
import { mediaMaxFileSizeBytes } from './media.config';
import {
  MediaPurpose,
  UploadedMediaFile,
  ValidatedMediaFile,
} from './media.types';

interface MediaSignature {
  mimeType: ValidatedMediaFile['mimeType'];
  extension: ValidatedMediaFile['extension'];
  mediaType: ValidatedMediaFile['mediaType'];
}

const MIME_EXTENSIONS: Readonly<Record<ValidatedMediaFile['mimeType'], readonly string[]>> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'application/pdf': ['.pdf'],
};

export function validateMediaFile(
  file: UploadedMediaFile | undefined,
  purpose: MediaPurpose,
): ValidatedMediaFile {
  if (!file) {
    throw new BadRequestException({
      code: 'MEDIA_FILE_REQUIRED',
      message: 'A single file field is required.',
    });
  }
  if (!Buffer.isBuffer(file.buffer) || file.buffer.length === 0 || file.size <= 0) {
    throw new BadRequestException({ code: 'MEDIA_FILE_EMPTY', message: 'The uploaded file is empty.' });
  }
  if (file.size !== file.buffer.length) {
    throw new BadRequestException({
      code: 'MEDIA_SIZE_MISMATCH',
      message: 'The uploaded file size is inconsistent.',
    });
  }
  if (file.size > mediaMaxFileSizeBytes()) {
    throw new PayloadTooLargeException({
      code: 'MEDIA_FILE_TOO_LARGE',
      message: `The uploaded file exceeds the ${mediaMaxFileSizeBytes()} byte limit.`,
    });
  }
  if (
    !file.originalname ||
    file.originalname.length > 255 ||
    /[\0-\x1f\x7f/\\]/.test(file.originalname)
  ) {
    throw new BadRequestException({
      code: 'MEDIA_FILENAME_UNSAFE',
      message: 'The uploaded filename is invalid.',
    });
  }

  const claimedMime = file.mimetype.toLowerCase() as ValidatedMediaFile['mimeType'];
  if (!Object.prototype.hasOwnProperty.call(MIME_EXTENSIONS, claimedMime)) {
    throw new BadRequestException({
      code: 'MEDIA_TYPE_UNSUPPORTED',
      message: 'Only JPG, PNG, WEBP and eligible PDF files are supported.',
    });
  }

  const claimedExtension = extname(file.originalname).toLowerCase();
  if (!MIME_EXTENSIONS[claimedMime].includes(claimedExtension)) {
    throw new BadRequestException({
      code: 'MEDIA_EXTENSION_MISMATCH',
      message: 'The file extension does not match its declared media type.',
    });
  }

  const detected = detectSignature(file.buffer);
  if (!detected) {
    throw new BadRequestException({
      code: 'MEDIA_SIGNATURE_INVALID',
      message: 'The file content is not a supported media format.',
    });
  }
  if (detected.mimeType !== claimedMime) {
    throw new BadRequestException({
      code: 'MEDIA_TYPE_MISMATCH',
      message: 'The file content does not match its declared media type.',
    });
  }
  if (detected.mediaType === 'DOCUMENT' && purpose !== MediaPurpose.DOCUMENT) {
    throw new BadRequestException({
      code: 'MEDIA_PDF_PURPOSE_INVALID',
      message: 'PDF files are accepted only for the DOCUMENT purpose.',
    });
  }

  return {
    buffer: file.buffer,
    mimeType: detected.mimeType,
    extension: detected.extension,
    mediaType: detected.mediaType,
    sizeBytes: file.size,
    checksumSha256: createHash('sha256').update(file.buffer).digest('hex'),
  };
}

function detectSignature(buffer: Buffer): MediaSignature | undefined {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: 'image/jpeg', extension: 'jpg', mediaType: 'IMAGE' };
  }
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return { mimeType: 'image/png', extension: 'png', mediaType: 'IMAGE' };
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mimeType: 'image/webp', extension: 'webp', mediaType: 'IMAGE' };
  }
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return { mimeType: 'application/pdf', extension: 'pdf', mediaType: 'DOCUMENT' };
  }
  return undefined;
}
