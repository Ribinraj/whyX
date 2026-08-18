import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import { validateMediaFile } from './media-file.validator';
import { MediaPurpose, UploadedMediaFile } from './media.types';

function upload(
  buffer: Buffer,
  originalname: string,
  mimetype: string,
): UploadedMediaFile {
  return { buffer, originalname, mimetype, size: buffer.length };
}

const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const pdf = Buffer.from('%PDF-1.7\n%%EOF', 'ascii');

describe('validateMediaFile', () => {
  const originalLimit = process.env.UPLOAD_MAX_BYTES;

  afterEach(() => {
    if (originalLimit === undefined) delete process.env.UPLOAD_MAX_BYTES;
    else process.env.UPLOAD_MAX_BYTES = originalLimit;
  });

  it('accepts a genuine image and canonicalizes a JPEG extension', () => {
    const result = validateMediaFile(
      upload(jpeg, 'customer-photo.jpeg', 'image/jpeg'),
      MediaPurpose.QUOTE,
    );

    expect(result).toMatchObject({
      mimeType: 'image/jpeg',
      extension: 'jpg',
      mediaType: 'IMAGE',
      sizeBytes: jpeg.length,
      checksumSha256: expect.stringMatching(/^[a-f0-9]{64}$/),
    });
  });

  it('rejects a claimed MIME type that disagrees with the magic bytes', () => {
    expect(() =>
      validateMediaFile(upload(png, 'photo.jpg', 'image/jpeg'), MediaPurpose.SERVICE_BEFORE),
    ).toThrow(BadRequestException);
  });

  it('rejects an extension that disagrees with the claimed MIME type', () => {
    expect(() =>
      validateMediaFile(upload(jpeg, 'photo.png', 'image/jpeg'), MediaPurpose.SERVICE_BEFORE),
    ).toThrow(BadRequestException);
  });

  it('allows PDF only for the DOCUMENT purpose', () => {
    expect(() =>
      validateMediaFile(upload(pdf, 'proof.pdf', 'application/pdf'), MediaPurpose.QUOTE),
    ).toThrow(BadRequestException);

    expect(
      validateMediaFile(upload(pdf, 'proof.pdf', 'application/pdf'), MediaPurpose.DOCUMENT),
    ).toMatchObject({ mediaType: 'DOCUMENT', mimeType: 'application/pdf', extension: 'pdf' });
  });

  it('rejects path-like original filenames even though names are never used for storage', () => {
    expect(() =>
      validateMediaFile(upload(jpeg, '../../photo.jpg', 'image/jpeg'), MediaPurpose.EMPLOYEE),
    ).toThrow(BadRequestException);
    expect(() =>
      validateMediaFile(upload(jpeg, 'folder\\photo.jpg', 'image/jpeg'), MediaPurpose.EMPLOYEE),
    ).toThrow(BadRequestException);
  });

  it('enforces the configured byte limit independently of multipart parsing', () => {
    process.env.UPLOAD_MAX_BYTES = '4';
    expect(() =>
      validateMediaFile(upload(jpeg, 'photo.jpg', 'image/jpeg'), MediaPurpose.SERVICE_AFTER),
    ).toThrow(PayloadTooLargeException);
  });
});
